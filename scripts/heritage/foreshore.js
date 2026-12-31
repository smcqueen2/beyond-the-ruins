import * as T from 'three'
import { margin } from './margin.mjs'

// Sparse shingle and tufts of rushes between the wet stones. Reuse the
// irregular pebble geometry, bury the underside and darken its waterline.
export function foreshore(scene,grid,parts,views,mobile,wind) {
  const {stones,rushes} = margin(grid,parts,views,mobile,wind)
  if (stones.length) {
    const shape = new T.IcosahedronGeometry(1,0)
    const p = shape.attributes.position
    const colours = []
    for (let i=0;i<p.count;i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
      const s = .94+.16*Math.sin(x*8+y*5-z*3)
      p.setXYZ(i,s*x,y+.14*Math.sin(x*13+z*7),s*z)
      const light = .67+.4*y
      colours.push(light,light,light)
    }
    shape.setAttribute('color',new T.Float32BufferAttribute(colours,3))
    shape.computeVertexNormals()
    const gravel = new T.InstancedMesh(shape,new T.MeshLambertMaterial({vertexColors:true}),stones.length)
    const o = new T.Object3D(), tint = new T.Color()
    for (const [i,[x,y,z,size,angle,tone,lift]] of stones.entries()) {
      o.position.set(x,z-.14*size,-y)
      o.rotation.set(.34*(tone-.5),angle*2*Math.PI,.28*(angle-.5))
      o.scale.set(size,size*(.43+.32*tone),size*(.68+.58*angle))
      o.updateMatrix()
      gravel.setMatrixAt(i,o.matrix)
      const grey = (.11+.22*tone)*(lift<.05 ? .58 : 1)
      gravel.setColorAt(i,tint.setRGB(grey,grey*(.86+.15*angle),grey*(.69+.31*angle)))
    }
    gravel.name = 'Shingle'
    gravel.receiveShadow = true
    scene.add(gravel)
  }
  if (!rushes.length) return
  const points = [], colours = [], indices = []
  for (const [x,y,z,h,a,tone] of rushes) {
    for (let k=0;k<9;k++) {
      const angle = k*2.4+6.28*a
      const u = Math.cos(angle), v = Math.sin(angle)
      const rise = h*(.84+.21*Math.sin(73*angle)), bend = h*(.42+.26*Math.cos(68*angle))
      const tip = .72+.32*tone+.14*Math.sin(13*angle)
      const i = points.length/3
      for (const [t,d] of [[0,-1],[0,1],[.56,-.74],[.56,.74],[1,0]]) {
        const r = .036+t*t*bend, w = .023*d*h
        points.push(x+r*u-w*v,z-.071+t*(rise+.071),-y+r*v+w*u)
        const l = .16+t*tip
        colours.push((.14+.09*tone)*l,.225*l,.059*l)
      }
      indices.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+3,i+4)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const tufts = new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  tufts.name = 'Rushes'
  tufts.receiveShadow = true
  scene.add(tufts)
}
