export const MODELS = {
  "minilm": {
    "key": "minilm",
    "id": "Xenova/all-MiniLM-L6-v2",
    "kind": "text",
    "revision": "751bff37182d3f1213fa05d7196b954e230abad9",
    "artifact": "onnx/model_quantized.onnx",
    "artifactChecksum": "afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1",
    "artifactBytes": 22972370,
    "quantization": "q8",
    "preprocessingVersion": "minilm-mean-l2-v1",
    "dimension": 384,
    "embeddingSchema": 1,
    "license": "apache-2.0",
    "reference": {
      "artifact": "onnx/model.onnx",
      "artifactChecksum": "759c3cd2b7fe7e93933ad23c4c9181b7396442a2ed746ec7c1d46192c469c46e",
      "artifactBytes": 90387606,
      "quantization": "fp32"
    },
    "componentChecksums": {
      "config.json": "7135149f7cffa1a573466c6e4d8423ed73b62fd2332c575bf738a0d033f70df7",
      "special_tokens_map.json": "b6d346be366a7d1d48332dbc9fdf3bf8960b5d879522b7799ddba59e76237ee3",
      "tokenizer.json": "da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0",
      "tokenizer_config.json": "9261e7d79b44c8195c1cada2b453e55b00aeb81e907a6664974b4d7776172ab3",
      "vocab.txt": "07eced375cec144d27c900241f3e339478dec958f92fddbc551f295c992038a3"
    }
  },
  "clip": {
    "key": "clip",
    "id": "Xenova/clip-vit-base-patch32",
    "kind": "visual",
    "revision": "6b7c523703ae26e39be4b03774966f8571c7f523",
    "artifact": "onnx/vision_model_quantized.onnx",
    "artifactChecksum": "583fd1110a514667812fee7d684952aaf82a99b959760c8d7dca7e0ab9839299",
    "artifactBytes": 89117001,
    "quantization": "q8",
    "preprocessingVersion": "clip-dom-canvas-center224-l2-v2",
    "dimension": 512,
    "embeddingSchema": 1,
    "license": "mit",
    "reference": {
      "artifact": "onnx/vision_model.onnx",
      "artifactChecksum": "fd6e1402a588279d1723c7534d4bcba5bc0b14b47dfab0e46f8c47b8270d7d40",
      "artifactBytes": 351685709,
      "quantization": "fp32"
    },
    "componentChecksums": {
      "config.json": "493ef57ff783e42d1530c91b53469b7fdf8db8a9c1408e86998fcb7899a4f495",
      "preprocessor_config.json": "6f638fb9401a6d6296feff533ee7efe657b787c49f954f82f5906b36ef2a1b1f"
    }
  },
  "dino": {
    "key": "dino",
    "id": "Xenova/dinov2-small",
    "kind": "visual",
    "revision": "c2bb04a51fab207c420665f1946016107bffc701",
    "artifact": "onnx/model_quantized.onnx",
    "artifactChecksum": "3afdc8bc63b50558d6e5770f5b799bb82455c2311183a2de43803f343a29d917",
    "artifactBytes": 24451943,
    "quantization": "q8",
    "preprocessingVersion": "dinov2-dom-canvas-cls224-l2-v2",
    "dimension": 384,
    "embeddingSchema": 1,
    "license": "apache-2.0-upstream",
    "reference": {
      "artifact": "onnx/model.onnx",
      "artifactChecksum": "83141175ec78b4ff9a2bb58a4c7c264ba0054d1c2e122e5a8114b79a8d4179ea",
      "artifactBytes": 88459888,
      "quantization": "fp32"
    },
    "componentChecksums": {
      "config.json": "471007e1c59df520030a2690998f4e0ba5d810bc4f959d1984f630d198faa07e",
      "preprocessor_config.json": "14e780d86fa1861f8751f868d7f45425b5feb55c38ca26f152ca5097ab30f828"
    }
  }
};
export const PRODUCTION_MODELS = {text:MODELS.minilm,visual:MODELS.dino};
