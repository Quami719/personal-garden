import {textInput} from './spark-text.js';
import wasmURL from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url';
import factoryURL from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url';
import {rasterModelImage} from './model-image.js';
import { needsEmbedding, embeddingKey } from "./embedding-state.js";
import {PRODUCTION_MODELS} from './model-registry.js';
import {descriptorMetadata} from './embedding-metadata.js';
import {verifiedModelCache} from './model-cache.js';
import {sha256} from './preservation.js';
let textModel, visualModel;
export async function enrich(
  sparks,
  kind,
  onProgress,
  signal,
  { allowDownload = false, onResult = async () => {} } = {},
) {
  const { pipeline, env, RawImage } = await import("@huggingface/transformers");
  const descriptor=PRODUCTION_MODELS[kind];
  env.backends.onnx.wasm.numThreads=1;
  // Keep WASM inference off the UI thread; image preparation stays on DOM canvas.
  env.backends.onnx.wasm.proxy=true;
  // Resolve the runtime from this build, including its native bundle; never a CDN.
  env.backends.onnx.wasm.wasmPaths={wasm:new URL(wasmURL,location.href).href,mjs:new URL(factoryURL,location.href).href};
  env.useWasmCache=false; // Same-origin service worker caches these optional runtime assets.
  // Keep only one inference session resident; the other model remains cached on disk.
  if(kind==='text' && visualModel){await visualModel.dispose();visualModel=null;}
  if(kind==='visual' && textModel){await textModel.dispose();textModel=null;}
  if(signal?.aborted)throw new Error('Model processing stopped.');
  if(!(kind==='text'?textModel:visualModel)){
    env.useCustomCache=true;
    env.customCache=await verifiedModelCache(descriptor,{allowDownload,signal,onProgress});
  }
  env.allowLocalModels = true;
  env.allowRemoteModels = false;
  // All inference happens in this browser. Only public model files are downloaded.
  if (kind === "text" && !textModel)
    textModel = await pipeline(
      "feature-extraction",
      `https://huggingface.co/${descriptor.id}/resolve/${descriptor.revision}`,
      {
        revision:descriptor.revision,
        dtype: descriptor.quantization,
        device: "wasm",
        local_files_only: true,
      },
    );
  if (kind === "visual" && !visualModel)
    visualModel = await pipeline(
      "image-feature-extraction",
      `https://huggingface.co/${descriptor.id}/resolve/${descriptor.revision}`,
      {
        revision:descriptor.revision,
        dtype: descriptor.quantization,
        device: "wasm",
        local_files_only: true,
      },
    );
  const results = new Map();
  const targets = sparks.filter((i) => needsEmbedding(i, kind,descriptor));
  for (let n = 0; n < targets.length; n++) {
    if (signal?.aborted) throw new Error("Model processing stopped.");
    const spark = targets[n];
    onProgress(
      `Reading ${kind === "text" ? "text" : "images"} · ${n + 1} of ${targets.length}`,
    );
    const output =
      kind === "text"
        ? await textModel(textInput(spark), {
            pooling: "mean",
            normalize: true,
          })
        : await visualModel(await rasterModelImage(spark.image,RawImage));
    if (signal?.aborted) throw new Error("Model processing stopped.");
    const vector = Array.from(output.data),norm=Math.hypot(...vector);
    if(vector.length!==descriptor.dimension || !norm || vector.some(n=>!Number.isFinite(n)))throw new Error('The local model returned invalid embeddings.');
    const input=kind==='text'?textInput(spark):spark.image||'';
    const metadata=descriptorMetadata(descriptor,await sha256(input));
    await onResult(spark.id, embeddingKey(spark, kind), vector.map(v=>v/norm),metadata,input);
    results.set(spark.id, vector);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return results;
}

export async function releaseModels(){
  const text=textModel,visual=visualModel;textModel=null;visualModel=null;
  await Promise.allSettled([text?.dispose?.(),visual?.dispose?.()]);
}
