// Inférence YOLO (export ONNX Ultralytics : sortie [1, 4+nc, N]) dans le navigateur.
export const CLASSES = ['nid_de_poule', 'fissure', 'debris', 'ralentisseur', 'obstacle_lateral', 'glissiere']; // même ordre que training/data.yaml
const SIZE = 640;
let session;
const work = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
const wctx = work.getContext('2d', { willReadFrequently: true });

export async function loadModel(url = 'models/roadsight.onnx') {
  session = await ort.InferenceSession.create(url, { executionProviders: ['webgpu', 'wasm'] });
}

export async function detect(video, conf = 0.4, iou = 0.5) {
  wctx.drawImage(video, 0, 0, SIZE, SIZE);
  const { data } = wctx.getImageData(0, 0, SIZE, SIZE);
  const n = SIZE * SIZE, f = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    f[i] = data[i * 4] / 255; f[n + i] = data[i * 4 + 1] / 255; f[2 * n + i] = data[i * 4 + 2] / 255;
  }
  const out = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, SIZE, SIZE]) });
  const o = out[session.outputNames[0]], N = o.dims[2], nc = o.dims[1] - 4, d = o.data;
  const sx = video.videoWidth / SIZE, sy = video.videoHeight / SIZE, boxes = [];
  for (let i = 0; i < N; i++) {
    let best = 0, c = 0;
    for (let k = 0; k < nc; k++) { const s = d[(4 + k) * N + i]; if (s > best) { best = s; c = k; } }
    if (best < conf) continue;
    const cx = d[i], cy = d[N + i], w = d[2 * N + i], h = d[3 * N + i];
    boxes.push({ x: (cx - w / 2) * sx, y: (cy - h / 2) * sy, w: w * sx, h: h * sy, score: best, classe: CLASSES[c] });
  }
  return nms(boxes, iou);
}

function iouOf(a, b) {
  const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return inter / (a.w * a.h + b.w * b.h - inter);
}
function nms(boxes, thr) {
  boxes.sort((a, b) => b.score - a.score);
  const keep = [];
  for (const b of boxes) if (keep.every(k => k.classe !== b.classe || iouOf(k, b) < thr)) keep.push(b);
  return keep;
}
