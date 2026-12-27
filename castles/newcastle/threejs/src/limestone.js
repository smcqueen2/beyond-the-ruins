import * as T from 'three';

// Reuse the existing stone photograph at its displayed scale. A wrapped
// filter at successively wider intervals separates the pits, the shallow
// flakes and the broad undulations of a face without a second sampler.
export function bedding(rgba) {
  const n = 512, row = n-1, size = n*n, wrap = size-1;
  // The extra fractional bits preserve shallow mineral variation through
  // the four passes. Reuse the temporary arrays as the radius increases.
  const grain = new Uint16Array(size), flake = new Uint16Array(size);
  const bed = new Uint16Array(size), scratch = new Uint16Array(size);
  for (let k = 0; k < size; k++) grain[k] = rgba[4*k] * 16;
  function smooth(input, step, output) {
    for (let k = 0; k < size; k++) {
      const start = k & ~row;
      scratch[k] = 2 * input[k] + input[start + ((k-step) & row)] + input[start + ((k+step) & row)];
    }
    const jump = step * n;
    for (let k = 0; k < size; k++) {
      output[k] = (8 + 2*scratch[k] + scratch[(k-jump)&wrap] + scratch[(k+jump)&wrap]) >> 4;
    }
  }
  smooth(grain, 1, flake);
  smooth(flake, 2, flake);
  smooth(flake, 4, bed);
  smooth(bed, 8, bed);
  for (let k = 0; k < size; k++) {
    const start = k & ~row, i = 4*k;
    const dx = .006/16 * (grain[start + ((k-1)&row)] - grain[start + ((k+1)&row)]) +
      .015/16 * (flake[start + ((k-2)&row)] - flake[start + ((k+2)&row)]) +
      .023/16 * (bed[start + ((k-6)&row)] - bed[start + ((k+6)&row)]);
    const dy = .006/16 * (grain[(k+n)&wrap] - grain[(k-n)&wrap]) +
      .015/16 * (flake[(k+2*n)&wrap] - flake[(k-2*n)&wrap]) +
      .023/16 * (bed[(k+6*n)&wrap] - bed[(k-6*n)&wrap]);
    const gain = 127.5 / Math.sqrt(dx * dx + dy * dy + 1);
    rgba[i] = 127.5 + dx * gain;
    rgba[i+1] = 127.5 + dy * gain;
    rgba[i+2] = 127.5 + gain;
    rgba[i+3] = 128 + 2.4/16 * (grain[k] - flake[k]) + 4.6/16 * (flake[k] - bed[k]);
  }
  return new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength);
}

export function relief(stone) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d');
  context.drawImage(stone.image, 0, 0, 512, 512);
  const data = bedding(context.getImageData(0, 0, 512, 512).data);
  // Supply the signed cavity term in A without canvas premultiplication.
  const map = new T.DataTexture(data, 512, 512);
  map.flipY = true;
  map.repeat.set(1.48, 1.48); // same scale as grain in gate-materials.js
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = stone.anisotropy;
  map.needsUpdate = true;
  return map;
}
