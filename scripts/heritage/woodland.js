import * as T from 'three'
import { sprig } from '../wards/sprig.js'
import { thinLeaves } from '../../castles/ogmore/threejs/src/leaf-light.js'

const tau = 2*Math.PI
const sequence = seed => () => ((seed = Math.imul(seed,1664525)+1013904223)>>>0)/4294967296

// The forks below are in tree-height units, measured from the root.
const forks = [[.13,.19,.55],[2.34,.22,.61],[4.21,.18,.50]]
function trunk() {
  const positions = [], uv = [], indices = []
  function limb(sides,rings) {
    for (const [i,[x,y,z,r]] of rings.entries()) {
      const start = positions.length/3
      for (let j=0;j<=sides;j++) {
        const a = tau*j/sides
        positions.push(x+r*Math.cos(a),y,z+r*Math.sin(a))
        uv.push(j/sides,y)
        const k = start+j, b = k-sides-1
        if (i && j) {
          if (r) indices.push(b-1,k-1,k)
          indices.push(b-1,k,b)
        }
      }
    }
  }
  limb(4,[[0,-.055,0,.052],[0,.085,0,.025],[-.025,.76,.012,.003]])
  for (const [a,r,z] of forks) {
    limb(3,[[-.006,z-.29,.002,.021],[r*Math.cos(a),z,r*Math.sin(a),0]])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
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

function branches() {
  // Folded fans could show just two thin edges above the battlements.
  // Cross three sprays at the fork instead. The three planes meet at right
  // angles, so at least one presents a broad face in any direction.
  const g = new T.BufferGeometry()
  const positions = [], normals = [], uv = [], indices = []
  function spray(u,v) {
    const base = positions.length/3
    for (const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const point = u.clone().multiplyScalar(x).addScaledVector(v,y)
      positions.push(...point)
      // Light all three as one rounded lobe with a common outward axis.
      point.z += .35
      normals.push(...point.normalize())
      uv.push(.5+.5*x,.5+.5*y)
    }
    indices.push(base,base+1,base+2,base,base+2,base+3)
  }
  const vec = (x,y,z)=>new T.Vector3(x,y,z)
  spray(vec(.40,0,0),vec(0,.37,0))
  spray(vec(-.23,-.23,0),vec(0,0,.32))
  spray(vec(.21,-.21,0),vec(0,0,-.30))
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  const leaves = new T.MeshLambertMaterial({map:sprig(true),side:T.DoubleSide,alphaTest:.29})
  leaves.onBeforeCompile = shader => {
    thinLeaves(shader)
    // Fade narrow edge views. At a distance, filtering fills the gaps
    // between the outer leaves first. Thin those tips but keep the fork.
    shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>',`
      vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv);
      float footprint = abs(dx.x*dy.y-dx.y*dy.x);
      float facing = footprint/max(1.e-9,dot(dx,dx)+dot(dy,dy));
      float tips = smoothstep(.30,.46,length(vMapUv-.5));
      float face = smoothstep(.026,.31,facing);
      float coverage = mix(.18+.82*face,.07+.93*face*face,tips);
      diffuseColor.a *= coverage*(1.-.52*tips*smoothstep(.00019,.00037,footprint));
      #include <alphatest_fragment>
    `).replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal = normalize(.82*viewMatrix[1].xyz + .91*normal*faceDirection);
      float edge = smoothstep(.18,.49,length(vMapUv-.5));
      diffuseColor.rgb *= mix(vec3(.81,.84,.82),vec3(1.20,1.17,1.04),edge);
    `)
  }
  return [g,leaves]
}

export function woodland(scene,roots,mobile,meanHue) {
  const logs = new T.InstancedMesh(...trunk(),roots.length)
  // Each lobe still costs six triangles. Fewer lobes offset the extra
  // vertices and overlap. Keep the count fixed as the camera moves.
  const counts = roots.map(([x,y,,h])=>Math.hypot(x,y)<90+2*h ? (mobile ? 5 : 7) : 4)
  const leaves = new T.InstancedMesh(...branches(),counts.reduce((a,b)=>a+b,0))
  logs.name = 'Branching trunks'
  leaves.name = 'Tree crowns'
  const obj = new T.Object3D(), tint = new T.Color()
  let k = 0
  for (const [i,[x,y,z,h,seed]] of roots.entries()) {
    const random = sequence(Math.imul(seed+1,478493))
    const spin = random()*tau
    obj.position.set(x,z,-y)
    obj.rotation.set(0,-spin,0)
    obj.scale.setScalar(h)
    obj.updateMatrix()
    logs.setMatrixAt(i,obj.matrix)
    const hue = meanHue+.012+(random()-.5)*.064, density = .112+random()*.062
    const spread = (.91+.22*random())*(counts[i]===4 ? 1.2 : 1)
    // Three existing forks and a more upright leader over the trunk
    // support even the smallest crown. Only the extra lobes lean away.
    const lean = .067*Math.sin(seed*2.41), taper = .12*Math.cos(seed*1.73)
    for (let j=0;j<counts[i];j++,k++) {
      const leader = j===3
      const [angle,radius,rise] = forks[j] || [j*2.4,.04+random()*.19,leader ? .77 : .46+.37*random()]
      const a = angle+spin+(leader ? Math.PI/2 : 0)
      const drift = j<4 ? 0 : lean*(rise-.46)*3
      const reach = leader ? radius*.24 : radius
      obj.position.set(x+h*(reach*Math.cos(a)+drift),z+h*(rise+(leader ? .5*taper : 0)),-y+h*reach*Math.sin(a))
      const tilt = leader ? -.13-random()*.28 : -.16-random()*1.18
      obj.rotation.set(tilt,Math.PI/2-a,random()*tau,'YXZ')
      const span = h*(.49+random()*.18)*spread*(j<4 ? 1 : .79)
      obj.scale.set(span*(1+taper),span*(1-taper),span)
      obj.updateMatrix()
      leaves.setMatrixAt(k,obj.matrix)
      const shade = .69+1.41*(rise-.5)
      leaves.setColorAt(k,tint.setHSL(hue,.36+random()*.17,density*shade*(.88+random()*.24)))
    }
  }
  logs.castShadow = leaves.castShadow = leaves.receiveShadow = true
  scene.add(logs,leaves)
  return leaves
}
