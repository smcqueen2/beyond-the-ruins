import { ringHeight, shadeRings } from './rings.mjs'
import * as T from 'three'

// Low-cost distant foliage for the authored parts of the landscape. Keep a repeatable
// silhouette across devices. The leaf cluster is drawn locally without external imagery.
function leafSpray(random) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  for (let i=0;i<160;i++) {
    const a = random()*Math.PI*2, r = Math.sqrt(random())*90
    const x = 128+Math.cos(a)*r, y = 128+Math.sin(a)*r
    const shade = Math.min(255,Math.floor(278-random()*90-y*.43))
    ctx.fillStyle = 'rgb('+shade+','+Math.min(255,shade+8)+','+Math.max(0,shade-14)+')'
    for (let j=0;j<30;j++) {
      ctx.beginPath()
      ctx.ellipse(x+(random()-.5)*41,y+(random()-.5)*34,1.7+random()*5.1,2.3,random()*Math.PI,0,Math.PI*2)
      ctx.fill()
    }
  }
  // Carry leaf colour into clear texels. On a distant crown linear mip
  // filtering otherwise brings a black border into every visible clump.
  const pixels = ctx.getImageData(0,0,256,256).data
  for (let i=0;i<pixels.length;i+=4) {
    if (!pixels[i+3]) pixels.set([173,184,160],i)
  }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer),256,256)
  map.colorSpace = T.SRGBColorSpace
  map.flipY = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

// Share a flared bole across the stand. The lowest ring stays buried on
// the same triangle as the old root, the upper rings taper into the spray.
function trunk() {
  const g = new T.CylinderGeometry(1,1,1,6,2,true)
  const {position:p,uv} = g.attributes
  for (let i=0;i<p.count;i++) {
    const level = Math.round(uv.getY(i)*2), angle = uv.getX(i)*Math.PI*2
    const radius = [.054,.029,.01][level]*(1+.15*Math.cos(angle*3))
    p.setXYZ(i,p.getX(i)*radius+[0,0,-.024][level],
      [-.5,-.35,.5][level],p.getZ(i)*radius)
  }
  g.computeVertexNormals()
  const bark = new T.MeshLambertMaterial({color:0x514133})
  bark.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 barkUV;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nbarkUV=uv;')
    shader.fragmentShader = 'varying vec2 barkUV;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float ridges = barkUV.x*17.+.17*sin(120.*barkUV.x+7.*barkUV.y);
        float crack = smoothstep(.25,.5,abs(fract(ridges)-.5));
        float resolved = 1.-smoothstep(.1,.55,fwidth(ridges));
        diffuseColor.rgb *= (.55+.61*smoothstep(.04,.4,barkUV.y))*(1.+resolved*(.22-.61*crack));
      `)
  }
  return [g,bark]
}

// Sample the triangle under each trunk. A bilinear sample can float on a steep bank.
export function heightAt(grid,x,y) {
  const {size,heights,step} = grid
  const a = (size-1)/2+x/step, b = (size-1)/2-y/step
  const col = Math.floor(a), row = Math.floor(b)
  if (col<0 || row<0 || col>=size-1 || row>=size-1) return grid.rings ? ringHeight(grid,x,y) : -Infinity
  const i = row*size+col, u = a-col, v = b-row
  if (u+v<1) return heights[i]*(1-u-v)+heights[i+1]*u+heights[i+size]*v
  return heights[i+size+1]*(u+v-1)+heights[i+1]*(1-v)+heights[i+size]*(1-u)
}

function groundShade(land,grid,roots) {
  // The finite sun map ends at the castle. Bake soft contact and canopy shade
  // into terrain vertices, preserving the underlying ground texture and normals.
  const {size:n,step} = grid, mid = (n-1)/2
  const color = new Float32Array(land.geometry.attributes.position.count*3).fill(1)
  for (const [x,y,,h] of roots) {
    const cx = mid+(x+.19*h)/step, cy = mid-(y+.17*h)/step, r = Math.max(2,h*.9/step)
    for (let i=Math.max(0,Math.floor(cx-r));i<=Math.min(n-1,cx+r);i++) {
      for (let j=Math.max(0,Math.floor(cy-r));j<=Math.min(n-1,cy+r);j++) {
        const shade = Math.max(0,1-((cx-i)**2+(cy-j)**2)/(r*r))
        const k = (j*n+i)*3
        color[k] = Math.min(color[k],1-shade*.76)
        color[k+1] = Math.min(color[k+1],1-shade*.68)
        color[k+2] = Math.min(color[k+2],1-shade*.53)
      }
    }
    if (grid.rings) shadeRings(grid,land.geometry.attributes.position.array,color,x+.19*h,y+.17*h,h)
  }
  land.geometry.setAttribute('color',new T.BufferAttribute(color,3))
  for (const child of land.children) {
    const count = child.geometry.attributes.position.count
    child.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(count*3).fill(1),3))
  }
  land.material.vertexColors = true
}

export function banks(scene,land,grid,groves,views,parts,mobile,woodland) {
  // Give the optional background its own placement sequence so appending
  // a distant stand leaves the foreground crowns and colour variation alone.
  const sequence = seed => () => ((seed = Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const random = sequence(4917), distant = sequence(89317)
  const edge = (grid.size-1)*grid.step/2
  const tau = Math.PI*2
  // Skip water and keep a clear corridor to every authored camera.
  const water = parts.filter(p=>p.material==='water').map(({at,size,rotate=0}) => {
    const a = T.MathUtils.degToRad(rotate), c = Math.cos(a), s = Math.sin(a)
    return (x,y,z) => z < at[2]+size[2]+.32 &&
      Math.abs(c*(x-at[0])+s*(y-at[1])) <= size[0]/2 &&
      Math.abs(c*(y-at[1])-s*(x-at[0])) <= size[1]/2
  })
  const roots = []
  for (const [cx,cy,spread,height] of groves) {
    const place = grid.rings && Math.max(Math.abs(cx),Math.abs(cy))>edge ? distant : random
    const angle = place()*tau
    for (let i=0;i<34;i++) {
      const u = (place()+place()-1)*spread, v = (place()+place()-1)*spread*.48
      const x = cx+u*Math.cos(angle)-v*Math.sin(angle)
      const y = cy+v*Math.cos(angle)+u*Math.sin(angle)
      const z = heightAt(grid,x,y), h = height*(.47+.68*place())
      if (!Number.isFinite(z) || water.some(wet=>wet(x,y,z)) || (mobile && i%3===0)) continue
      if (views.some(({eye:[a,b,c],look:[d,e,f]})=>{
        const t = T.MathUtils.clamp(((x-a)*(d-a)+(y-b)*(e-b))/Math.max(.01,(d-a)**2+(e-b)**2),0,1)
        return Math.hypot(a+(d-a)*t-x,b+(e-b)*t-y)<h*.8+3 && c+(f-c)*t<z+h+2
      })) continue
      roots.push([x,y,z,h])
    }
  }
  if (!roots.length) return
  groundShade(land,grid,roots)
  const logs = new T.InstancedMesh(...trunk(),roots.length)
  const cards = woodland ? (mobile ? 9 : 16) : (mobile ? 5 : 9)
  // Shade each clump by its place on the crown. Lighting each flat sheet in
  // isolation exposed the planes, especially when seen from above. The map
  // keeps colour detail within the spray and uses alpha for the silhouette.
  // A shallow convex spray has a silhouette even when seen edge-on.
  const spray = new T.BufferGeometry()
  spray.setAttribute('position',new T.Float32BufferAttribute([
    -.5,-.5,-.11, .5,-.5,-.11, .5,.5,-.11, -.5,.5,-.11, 0,0,.095
  ],3))
  spray.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,.5,.5],2))
  spray.setIndex([0,1,4,1,2,4,2,3,4,3,0,4])
  const leaves = new T.InstancedMesh(spray,
    new T.MeshBasicMaterial({map:leafSpray(random),side:T.DoubleSide,alphaTest:.36}),roots.length*cards)
  const obj = new T.Object3D(), tint = new T.Color()
  for (const [i,[x,y,z,h]] of roots.entries()) {
    obj.position.set(x,z+h*.31,-y)
    obj.rotation.set(0,i*2.4,0)
    obj.scale.set(h,h*.7,h)
    obj.updateMatrix()
    logs.setMatrixAt(i,obj.matrix)
    const hue = .18+random()*.084, density = .068+random()*.088
    for (let j=0;j<cards;j++) {
      const a = j*2.4+i
      const radius = h*(.06+random()*.19)
      const rise = random()
      obj.position.set(x+radius*Math.cos(a),z+h*(.53+rise*.29),-y+radius*Math.sin(a))
      obj.rotation.set(-.16-random()*1.18,a,.24*random(),'YXZ')
      obj.scale.setScalar(h*(.61+random()*.35))
      obj.updateMatrix()
      const k = i*cards+j
      leaves.setMatrixAt(k,obj.matrix)
      const sun = .5+.3535*(Math.sin(a)-Math.cos(a))
      const shade = .37+.86*rise+.42*sun
      leaves.setColorAt(k,tint.setHSL(hue,.31+random()*.23,density*shade*(.88+random()*.24)))
    }
  }
  woodland?.(leaves,logs,roots,cards)
  logs.castShadow = leaves.castShadow = leaves.receiveShadow = true
  scene.add(logs,leaves)
}
