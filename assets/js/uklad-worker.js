// Głębia ze zdjęcia i układanie tkaniny, poza głównym wątkiem, żeby strona nie zamierała.
// Zdjęcie nie opuszcza urządzenia: model pobiera się raz i liczy się tutaj.
import { unwrap, upsample } from './uklad.js';

const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
const MODEL = new URL('../model/depth-anything-v2-small-q8.onnx', import.meta.url).href;
const SIZE = 518;
let session = null, ort = null, depth = null, depthOf = 0;

async function load() {
  ort = await import(ORT + 'ort.wasm.min.mjs');
  ort.env.wasm.wasmPaths = ORT;
  return ort.InferenceSession.create(MODEL, { executionProviders: ['wasm'] });
}
async function run(rgba) {
  session ??= load().catch(e => { session = null; throw e; });
  const s = await session, n = SIZE * SIZE, x = new Float32Array(n * 3), mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) x[c * n + i] = (rgba[i * 4 + c] / 255 - mean[c]) / std[c];
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, SIZE, SIZE]) });
  return out[s.outputNames[0]].data;
}

// Zadania po kolei: głębia liczy się raz na zdjęcie, układ po każdej zmianie zaznaczenia
let queue = Promise.resolve();
onmessage = ({ data: q }) => {
  queue = queue.then(async () => {
    try {
      if (depthOf !== q.photo) { if (!q.rgba) throw new Error('brak zdjęcia'); depth = await run(q.rgba); depthOf = q.photo; }
      const lay = unwrap(depth, SIZE, q.mask, q.w, q.h, q.heightPx);
      const full = lay && upsample(lay, q.W, q.H);
      postMessage({ id: q.id, full }, full ? [full.U.buffer, full.V.buffer, full.size.buffer] : []);
    } catch (e) { postMessage({ id: q.id, error: String(e) }); }
  });
};
