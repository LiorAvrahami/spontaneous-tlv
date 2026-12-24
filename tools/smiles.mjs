// Seven expression numbers for every face in faces.bin (N x 112 x 112 x 3 bytes, RGB), as one JSON line per face. Called by tools/photos.py.
// Setup once: npm i --prefix PRIVATE_DIR @vladmandic/face-api@1.7.15 @tensorflow/tfjs@4 @tensorflow/tfjs-backend-wasm@4
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import path from 'node:path';
const [dir, file] = process.argv.slice(2), need = createRequire(path.resolve(dir, 'x.js')), tf = need('@tensorflow/tfjs'), wasm = need('@tensorflow/tfjs-backend-wasm');
wasm.setWasmPaths(path.dirname(need.resolve('@tensorflow/tfjs-backend-wasm')) + '/'); await tf.setBackend('wasm'); await tf.ready();
const api = need('@vladmandic/face-api/dist/face-api.node-wasm.js'), net = api.nets.faceExpressionNet; await net.loadFromDisk(path.join(path.dirname(need.resolve('@vladmandic/face-api/package.json')), 'model'));
const b = readFileSync(file), S = 112 * 112 * 3, K = ['neutral', 'happy', 'sad', 'angry', 'fearful', 'disgusted', 'surprised'];
for (let i = 0; i < b.length; i += S) { const t = tf.tensor3d(new Uint8Array(b.subarray(i, i + S)), [112, 112, 3], 'int32'), r = await net.predictExpressions(t); console.log(JSON.stringify(K.map(k => +r[k].toFixed(4)))); t.dispose(); }
