// Bark for the display trees. Their growth runs along V, around the limb
// along U. The sawn boards on gates, roofs and furniture keep their own map.
// A periodic field lets the furrows meet at the seam of a complete turn.
export function barkTexture(T, turns = 1, length = 1) {
  const size = 256, texels = new Uint8Array(4*size*size);
  let seed = 3249;
  const noise = Float32Array.from({ length: size*size }, () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed / 4294967296;
  });
  const ease = t => t*t*(3-2*t);
  const blend = (a,b,t) => a+(b-a)*t;
  function field(u,v,w,h) {
    const x=u*w, y=v*h, i=Math.floor(x), j=Math.floor(y);
    const a=i&(w-1), b=(i+1)&(w-1);
    const c=(j&(h-1))*size, d=((j+1)&(h-1))*size;
    const t=ease(x-i);
    return blend(blend(noise[c+a],noise[c+b],t),blend(noise[d+a],noise[d+b],t),ease(y-j));
  }
  for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
    const u=x/size, v=y/size, k=y*size+x;
    const curl=field(u,v,8,8), grain=noise[k];
    const s=u+.036*curl+.011*field(u,v,32,16)+.003*grain;
    const bark=field(s,v,32,8), scale=field(s,v,64,16);
    const fine=field(s,v,128,64);
    const split = 1-T.MathUtils.smoothstep(Math.abs(bark+.26*scale+.09*fine-.64),.008,.098);
    const tone = 73 + 76*scale + 30*curl + 42*(fine-.5) + 35*(grain-.5) - 59*split;
    const lichen = T.MathUtils.smoothstep(field(u,v,8,16)+.26*fine+.13*grain,.97,1.23);
    texels[4*k]   = Math.max(9,tone + 19*lichen);
    texels[4*k+1] = Math.max(7,.92*tone + 29*lichen);
    texels[4*k+2] = Math.max(6,.78*tone + 13*lichen);
    texels[4*k+3] = 255;
  }
  const map = new T.DataTexture(texels,size,size);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(turns,length);
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
