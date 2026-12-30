import * as T from 'three'
import { shadeRings } from './rings.mjs'
import { planting } from './groves.mjs'
import { woodland } from './woodland.js'
export { heightAt } from './groves.mjs'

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
  const roots = planting(grid,groves,views,parts,mobile)
  if (!roots.length) return
  groundShade(land,grid,roots)
  woodland(scene,roots,mobile)
}
