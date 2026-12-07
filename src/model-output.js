// DINOv2 returns a token sequence. Its first token represents the whole image;
// patch tokens must never be flattened into the collection's embedding space.
export function modelVector(output, descriptor) {
  const {data, dims} = output;
  let values = data;
  if (descriptor.key === 'dino') {
    if (dims?.length !== 3 || dims[0] !== 1 || dims[2] !== descriptor.dimension ||
        dims[1] < 1 || data.length !== dims[1] * descriptor.dimension)
      throw new Error('The local visual model returned an invalid token sequence.');
    values = data.subarray(0, descriptor.dimension);
  }
  const vector = Array.from(values), norm = Math.hypot(...vector);
  if (vector.length !== descriptor.dimension || !norm || vector.some(n => !Number.isFinite(n)))
    throw new Error('The local model returned invalid embeddings.');
  return vector.map(value => value / norm);
}
