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
    const shade = Math.min(255,Math.floor(291-random()*62-y*.43))
    ctx.fillStyle = 'rgb('+shade+','+shade+','+shade+')'
    for (let j=0;j<30;j++) {
      ctx.beginPath()
      ctx.ellipse(x+(random()-.5)*44,y+(random()-.5)*39,2+random()*7,2.8,random()*Math.PI,0,Math.PI*2)
      ctx.fill()
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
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

export function banks(scene,land,grid,groves,views,parts,mobile) {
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
  const logs = new T.InstancedMesh(new T.CylinderGeometry(.012,.037,1,5),
    new T.MeshLambertMaterial({color:0x524333}),roots.length)
  const cards = mobile ? 5 : 9
  // Shade each clump by its place on the crown. Lighting each flat sheet in
  // isolation exposed the planes, especially when seen from above. The map
  // keeps colour detail within the spray and uses alpha for the silhouette.
  const leaves = new T.InstancedMesh(new T.PlaneGeometry(),
    new T.MeshBasicMaterial({map:leafSpray(random),side:T.DoubleSide,alphaTest:.46}),roots.length*cards)
  const obj = new T.Object3D(), tint = new T.Color()
  for (const [i,[x,y,z,h]] of roots.entries()) {
    obj.position.set(x,z+h*.31,-y)
    obj.rotation.set(0,0,0)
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
      const shade = .38+.53*rise+.41*sun
      leaves.setColorAt(k,tint.setHSL(hue,.31+random()*.23,density*shade*(.88+random()*.24)))
    }
  }
  logs.castShadow = leaves.castShadow = leaves.receiveShadow = true
  scene.add(logs,leaves)
}
