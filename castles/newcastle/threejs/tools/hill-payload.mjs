import { readFile } from 'node:fs/promises';

// The offline viewer expects the original little-endian signed centimetres.
// Consecutive samples normally differ by less than 1.28 m. Reserve -128
// for the occasional cliff or row boundary needing both original bytes.
function unpack(base64, size) {
  const packed = atob(base64);
  const bytes = new Uint8Array(size);
  let h = 0;
  for (let i = 0, j = 0; i < packed.length;) {
    const step = packed.charCodeAt(i++);
    if (step === 128) h = packed.charCodeAt(i++) + 256 * packed.charCodeAt(i++);
    else h += step < 128 ? step : step - 256;
    bytes[j++] = h;
    bytes[j++] = h >> 8;
  }
  return bytes;
}

export function hillModule(raw) {
  const codes = [];
  let previous = 0;
  for (let i = 0; i < raw.length; i += 2) {
    const h = raw.readInt16LE(i), step = h - previous;
    if (step < -127 || step > 127) codes.push(128, raw[i], raw[i + 1]);
    else codes.push(step & 255);
    previous = h;
  }
  const data = Buffer.from(codes).toString('base64');
  if (!raw.equals(unpack(data, raw.length))) throw new Error('Terrain failed lossless round trip');
  return 'export default (' + unpack + ')("' + data + '",' + raw.length + ');';
}

// Only the standalone build replaces the binary module. Keep the raw
// survey and the scripts that read it for daylight and tour checks intact.
export const hillPayload = {
  name: 'newcastle-hill',
  setup(build) {
    build.onLoad({ filter: /[/\\]land\.bin$/ }, async ({ path }) => ({
      contents: hillModule(await readFile(path)), loader: 'js',
    }));
  },
};
