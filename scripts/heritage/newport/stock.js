import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {furnish} from '../objects.js'
import {local} from '../placement.mjs'
import {bearing} from './river.mjs'

// Illustrative daily work, not additional tour stops. Positions are in the
// reconstruction's river frame, in metres. See sites/newport/README.md,
// Knight fig. 2 (hall and dock) and the gatehouse discussion on p. 37.
const origin = {at:[0,0,0],rotate:bearing}
const world = (x,y,h)=>local(origin,x,y,h)

export function stations(height) {
  // Beyond the eight residents in named visits, low keeps four compact
  // figures, medium has eight, and high has all seventeen. Heights of null
  // use the sloping terrain. Other heights are the raised path or a floor.
  const rows = [
    [0,'counsel',-8.36,1.37,.03,81,2.76,true],
    [1,'provisions',-28.5,.6,null,62,2.3],
    [0,'provisions',-1.56,15.98,4.05,-115,5.96,true],
    [1,'watch',-12.82,28.26,7.8,-12,4.3,true],
    [1,'watch',-15.67,2.32,.02,86,10.28,true],
    [0,'provisions',-20.48,4.02,null,13,6.05],
    [2,'watch',-.97,-14.32,7.95,100,1.18,true],
    [2,'counsel',-25.33,7.17,null,29,9.49],
    [2,'watch',-15.13,14.81,.02,22,1.62],
    [2,'counsel',-14.86,8.3,.02,-33,8.1],
    [2,'counsel',-4.79,23.98,4.05,-9,6.68]
  ]
  return rows.map(([minimum,task,x,y,h,angle,start,solo])=>{
    // A pair is specified at its midpoint. A lone guard or worker has a
    // fixed foot position and facing. Undo household's first-person offset.
    const rotate = bearing+angle-(solo ? 90-T.MathUtils.radToDeg(.42) : 0)
    const foot = world(x,y,h ?? 0)
    const at = solo ? local({at:foot,rotate},.68,0) : foot
    if (h===null) at[2] = height(new T.Vector3(at[0],0,-at[1]))
    return {task,at,rotate,solo,start,minimum}
  })
}

// Reuse the household collection. Newport already has counters and linen
// on trestles, so take only the objects above the standard 816 mm top.
function template(goods) {
  const parts = []
  const p = {goods,at:[0,0,0],rotate:0,offset:-.38}
  const {children:[source]} = furnish(new T.Group(),[p],(g,kind,row,u,h)=>{
    if (goods!=='casks' && h<.816) return
    const part = g.index ? g.toNonIndexed() : g.clone()
    if (goods!=='casks') part.translate(0,-.816,0)
    parts.push(part)
  })
  source.geometry.dispose()
  source.material.dispose()
  return mergeGeometries(parts)
}

export function stock(height) {
  const group = new T.Group()
  group.name = 'Newport provisions'
  const shapes = {bread:template('bread'),pottery:template('pottery'),casks:template('casks')}
  const parts = []
  function place(kind,[x,n,z],angle,scale=1) {
    parts.push(shapes[kind].clone().scale(scale,scale,scale)
      .rotateY(T.MathUtils.degToRad(angle)).translate(x,z,-n))
  }
  // Batch each space separately for ordinary Three.js frustum culling.
  function batch(name,light) {
    const mesh = new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({
      color:new T.Color().setScalar(light),vertexColors:true,roughness:.82
    }))
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    parts.length = 0
  }
  // Top surfaces of the three temporary stalls in reconstructions/newport.
  for (const [x,y,angle,items] of [
    [-32,1,6,[['bread',-1.43],['bread',-.07],['pottery',1.37]]],
    [-29,10,9,[['pottery',-1.36],['pottery',-.08],['bread',1.31]]],
    [-32,-8,-10,[['bread',-.87],['pottery',.85]]]
  ]) {
    const stall = {at:world(x,y,.89),rotate:bearing+angle}
    for (const [kind,v] of items) place(kind,local(stall,.48,v),stall.rotate+(v>0 ? -86 : 93),1.2)
  }
  for (const [x,y,a] of [[-30.15,-.44,48],[-27.07,10.45,-18],[-30.47,-6.97,22]]) {
    const [e,n] = world(x,y,0)
    place('casks',[e,n,height(new T.Vector3(e,0,-n))-.015],bearing+a)
  }
  batch('Stall goods',.85)
  place('casks',world(-8.15,2.6,.03),bearing+24)
  batch('Landing barrels',.57)
  // Between the individual trenchers and cups, clear of both aisles.
  for (const [kind,x,y,a] of [
    ['bread',-3.55,15.52,76],['pottery',-3.55,20.57,-88],
    ['pottery',-6.61,17.2,97],['bread',-6.61,20.61,-78]
  ]) place(kind,world(x,y,4.926),bearing+a)
  batch('Hall tableware',.59)
  return group
}
