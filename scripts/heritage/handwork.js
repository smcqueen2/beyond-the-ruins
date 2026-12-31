import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Small objects in metres. Neither the paper nor the wax bears an
// inscription or device. A key or a letter is a prompt for a conversation,
// never a claim about an individual find.
function object(pair, name) {
  const pieces = []
  function part(geometry, colour, x, y, z) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    const c = new T.Color(colour)
    const tint = new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
    for (let i=0;i<tint.count;i++) tint.setXYZ(i,c.r,c.g,c.b)
    g.setAttribute('color',tint)
    pieces.push(g.translate(x,y,z))
  }
  if (name==='Key') {
    const iron = 0x564a3d, edge = 0xbd9356
    part(new T.TorusGeometry(.032,.0065,6,20),edge,0,-.012,0)
    part(new T.CylinderGeometry(.009,.01,.148,12),iron,0,-.118,0)
    for (const h of [-.057,-.067,-.144]) part(new T.CylinderGeometry(.013,.013,.007,12),edge,0,h,0)
    part(new T.BoxGeometry(.035,.023,.01),iron,.021,-.17,0)
    for (const h of [-.162,-.179]) part(new T.BoxGeometry(.011,.008,.01),iron,.043,h,0)
  } else {
    // Show the turn of the roll at either end. The ties sit clear of
    // the fingertips, with the unmarked seal facing the visitor.
    const profile = [[.015,-.11],[.021,-.11],[.021,.161],[.014,.161],[.014,.149],[0,.149]]
    part(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),18),0xe6cf9c,0,0,0)
    for (const h of [-.067,.079,.09]) part(new T.CylinderGeometry(.023,.023,.006,18),0x77502c,0,h,0)
    part(new T.CylinderGeometry(.022,.023,.009,14).rotateX(Math.PI/2),0xab3520,0,.084,.024)
    part(new T.TorusGeometry(.016,.002,5,14),0xd55033,0,.084,.029)
  }
  const mesh = new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({
    vertexColors:true,roughness:name==='Key' ? .38 : .72,metalness:name==='Key' ? .42 : 0
  }))
  mesh.castShadow = mesh.receiveShadow = true
  mesh.name = name
  pair.add(mesh)
  return mesh
}

// Anchor to the same hand target on both levels of the rig, including a
// portrait arriving while paused. Never attach to a disappearing stand-in.
export function exchange(pair, row, roles) {
  const messenger = row.task==='watch'
  const key = row.goods==='chest'
  if (!(messenger || key || row.goods==='writing')) return
  const token = object(pair,key ? 'Key' : 'Sealed roll')
  const actor = messenger ? 1 : 0
  const turn = new T.Quaternion(), tilt = new T.Euler()
  for (const role of roles) role.inspect = messenger ? 6.1 : 2.7
  roles[actor].offer = (frame,hand,side,weight,lift,sway) => {
    hand.set(side*(.214-.105*weight)+sway,1.028+lift+.185*weight,.31+.204*weight)
    hand.y += .063*Math.sin(weight*Math.PI)
    token.position.copy(hand).applyMatrix4(frame.matrix)
    token.scale.copy(frame.scale)
    turn.setFromEuler(tilt.set(key ? .03 : .25+.26*weight,side*1.04,.08*side,'YXZ'))
    token.quaternion.multiplyQuaternions(frame.quaternion,turn)
  }
}
