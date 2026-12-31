import * as T from 'three'
import {bearing} from './river.mjs'

// Mipmapped aggregate and broad patches break up the larger painted
// surfaces. Use local metres so lanes, lawns and gables keep their scale.
function grain(material) {
  const bytes=new Uint8Array(128*128*4)
  let state=103
  for(let i=0;i<bytes.length;i++) {
    state=Math.imul(state,1664525)+1013904223>>>0
    bytes[i]=state>>>24
  }
  const map=new T.DataTexture(bytes,128,128)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=map.needsUpdate=true
  material.onBeforeCompile=shader=>{
    shader.uniforms.aggregate={value:map}
    shader.vertexShader='varying vec3 streets;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n streets=position;')
    shader.fragmentShader='varying vec3 streets; uniform sampler2D aggregate;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 metres=streets.xz+streets.y*vec2(.63,.78);
      vec3 tint=diffuseColor.rgb;
      float green=smoothstep(.012,.041,tint.g-max(tint.r,tint.b));
      float dust=texture2D(aggregate,metres*.19).r-.5;
      float stain=texture2D(aggregate,metres*.005).g-.5;
      float patchy=texture2D(aggregate,metres*.0014).b-.5;
      float patina=dust*.54+stain*.21+patchy*.28;
      diffuseColor.rgb*=max(vec3(.27),vec3(.94+patina*(.54+green*1.4))+
        green*patchy*vec3(.35,.04,-.3));
    `)
  }
}

// Work in the generator's local frame (across the Usk, upstream, up).
// Keep the small detail in vertex colours, with one indexed draw per district.
export function streetscape(lite=false) {
  const city = new T.Group()
  city.name = 'Newport today'
  city.rotation.y = T.MathUtils.degToRad(bearing)
  const material = new T.MeshStandardMaterial({vertexColors:true,roughness:.88})
  if(!lite) grain(material)
  const colours = new Map()
  let vertices=[], coloursRGB=[], indices=[]
  let seed = 4817
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function face(a,b,c,d,colour) {
    let rgb = colours.get(colour)
    if (!rgb) {
      rgb = new T.Color(colour).toArray().map(v=>Math.round(v*255))
      colours.set(colour,rgb)
    }
    const i = vertices.length/3
    for (const [x,y,z] of d ? [a,b,c,d] : [a,b,c]) {
      vertices.push(x,z,-y)
      coloursRGB.push(...rgb)
    }
    indices.push(i,i+1,i+2)
    if (d) indices.push(i,i+2,i+3)
  }
  function batch(name,shadow=true) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geometry.setAttribute('color',new T.Uint8BufferAttribute(coloursRGB,3,true))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry,material)
    mesh.name = name
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    city.add(mesh)
    vertices=[]; coloursRGB=[]; indices=[]
    return mesh
  }

  function solid(low,high,colour) {
    face(...high,colour)
    face(low[3],low[2],low[1],low[0],colour)
    for (let i=0;i<4;i++) {
      const j=(i+1)%4
      face(low[i],low[j],high[j],high[i],colour)
    }
  }
  function beam([x,y,z],[u,v,w],width,height,colour) {
    const angle=Math.atan2(v-y,u-x), c=Math.cos(angle), s=Math.sin(angle)
    const tilt=Math.atan2(w-z,Math.hypot(u-x,v-y))
    const a=height/2*Math.sin(tilt), b=height/2*Math.cos(tilt)
    const point=(x,y,z,k,h)=>[x-h*a*c-k*width*s/2,y-h*a*s+k*width*c/2,z+h*b]
    const layer=h=>[point(x,y,z,-1,h),point(u,v,w,-1,h),point(u,v,w,1,h),point(x,y,z,1,h)]
    solid(layer(-1),layer(1),colour)
  }
  function box(x,y,z,length,width,height,colour,angle=0) {
    const dx=Math.cos(angle)*length/2, dy=Math.sin(angle)*length/2
    beam([x-dx,y-dy,z+height/2],[x+dx,y+dy,z+height/2],width,height,colour)
  }
  function cylinder(x,y,z,r,height,colour,sides=12,top=r) {
    const p=(i,r,z)=>[x+r*Math.cos(i*2*Math.PI/sides),y+r*Math.sin(i*2*Math.PI/sides),z]
    for(let i=0;i<sides;i++) {
      const a=p(i,r,z), b=p(i+1,r,z), c=p(i+1,top,z+height), d=p(i,top,z+height)
      face(a,b,c,top ? d : null,colour)
      if(top) face(d,c,[x,y,z+height],null,colour)
    }
  }
  const leaf = new T.IcosahedronGeometry(1).attributes.position
  const greens = ['#384d2f','#506637','#698548','#6f824a','#455d2f','#5b793d','#344c2d','#778847']
  function tree(x,y,z,h) {
    cylinder(x,y,z,h*.023,h*.65,'#594b41',6,h*.012)
    const start = Math.floor(random()*greens.length)
    for (let n=0;n<(lite ? 3 : 11);n++) {
      const r = h*(n ? .105+random()*.075 : .29), dx=n ? .21*h*Math.sin(n*2.51) : 0, dy=n ? .21*h*Math.cos(n*2.51) : 0
      const dz=h*(n ? .5+random()*.35 : .69)
      const point=i=>[x+dx+r*leaf.getX(i),y+dy+r*leaf.getY(i),z+dz+r*1.1*leaf.getZ(i)]
      for(let i=0;i<leaf.count;i+=3) {
        const tint=leaf.getZ(i)+leaf.getZ(i+1)+leaf.getZ(i+2)>0 ? 2 : 0
        face(point(i),point(i+1),point(i+2),null,greens[(start+n)%2+tint+(n%2)*4])
      }
    }
  }
  function car(x,y,z,angle,colour) {
    const c=Math.cos(angle),s=Math.sin(angle)
    const at=(u,v,h)=>[x+c*u-s*v,y+s*u+c*v,z+h]
    const panel=(u,v,h,l,w,d,tint)=>box(...at(u,v,h),l,w,d,tint,angle)
    panel(0,0,.19,4.18,1.83,.63,colour)
    const ring=(a,b,w,h)=>[at(a,-w,h),at(b,-w,h),at(b,w,h),at(a,w,h)]
    solid(ring(-1.86,1.31,.86,.81),ring(-1.32,.52,.72,1.41),'#314455')
    panel(-.4,0,1.405,1.9,1.5,.086,colour)
    if(lite) return
    for(const side of [-1,1]) {
      for(const u of [-1.3,1.33]) panel(u,side*.84,.01,.61,.24,.53,'#23272a')
      panel(-2.1,side*.6,.57,.06,.39,.17,'#c53322')
      panel(2.09,side*.6,.58,.06,.48,.15,'#ebe8ce')
      beam(at(-.48,side*.86,.81),at(-.48,side*.73,1.43),.09,.09,colour)
    }
    panel(-2.1,0,.32,.04,.5,.14,'#e7b442')
  }
  return {city,batch,box,beam,quad:face,cylinder,tree,car,random,lite}
}
