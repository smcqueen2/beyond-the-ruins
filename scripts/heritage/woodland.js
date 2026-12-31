import * as T from 'three'

const tau = 2*Math.PI
const sequence = seed => () => ((seed = Math.imul(seed,1664525)+1013904223)>>>0)/4294967296

// One cutout for every branch. Draw forks and leaf pairs into the spray,
// with light collecting at the ends of the shoots. The colours of empty
// pixels matter when linear filtering mixes neighbouring texels in a mip.
function brush() {
  const random = sequence(2875)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 384
  const ctx = canvas.getContext('2d')
  function twig(x,y,u,v,width) {
    ctx.lineWidth = width
    ctx.strokeStyle = '#665c47'
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+u,y+v)
    ctx.stroke()
  }
  for (let i=0;i<30;i++) {
    const angle = i*2.4+.3*random(), radius = 79+65*random()
    const u = radius*Math.cos(angle), v = radius*Math.sin(angle)
    twig(192,192,u,v,2.6)
    for (let j=0;j<12;j++) {
      const t = .24+.065*j, sun = (.68+.34*t)*(.82+.28*random())
      const a = angle+(j%2 ? 1 : -1)*(.45+.89*random())
      const len = Math.min(161-t*radius,25+35*random())
      const x = 192+u*t, y = 192+v*t, dx = len*Math.cos(a), dy = len*Math.sin(a)
      twig(x,y,dx,dy,1.55)
      for (let k=0;k<10;k++) {
        const b = a+(k%2 ? 1 : -1)*(.26+1.21*random())
        const s = (k+1)/10, r = 4+6*random()
        const tone = Math.floor((137+110*random()+24*s)*sun)
        ctx.fillStyle = 'rgb('+tone+','+Math.min(255,tone+9)+','+Math.floor(.88*tone)+')'
        ctx.beginPath()
        ctx.ellipse(x+s*dx+r*.83*Math.cos(b),y+s*dy+r*.83*Math.sin(b),r,r*.39,b,0,tau)
        ctx.fill()
      }
    }
  }
  const pixels = ctx.getImageData(0,0,384,384).data
  for (let i=0;i<pixels.length;i+=4) {
    if (!pixels[i+3]) pixels.set([173,184,160],i)
  }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer),384,384)
  map.colorSpace = T.SRGBColorSpace
  map.flipY = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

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
  // As in Ogmore's habitat, twist the lobes around a raised centre and
  // soften the edge-on strips only where each spray is still resolved.
  const g = new T.BufferGeometry()
  const positions = [0,0,.167], uv = [.5,.5], indices = []
  for (let j=0;j<6;j++) {
    const a = tau*j/6, x = Math.cos(a), y = Math.sin(a)
    const r = .51+.058*Math.sin(a*2+.9)
    positions.push(x*r,y*r,.042*Math.cos(a*3))
    uv.push(.5+.54*x,.5+.54*y)
    indices.push(0,j+1,1+(j+1)%6)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const leaves = new T.MeshLambertMaterial({map:brush(),side:T.DoubleSide,alphaTest:.29})
  leaves.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>',`
      vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv);
      float area = abs(dx.x*dy.y-dx.y*dy.x);
      float ratio = area/max(1.e-9,dot(dx,dx)+dot(dy,dy));
      float visibleFace = max(smoothstep(.068,.267,ratio),smoothstep(.00016,.00083,ratio*area));
      diffuseColor.a *= .16+.84*visibleFace;
      #include <alphatest_fragment>
    `).replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal = normalize(viewMatrix[1].xyz + .54*normal);
    `)
  }
  return [g,leaves]
}

export function woodland(scene,roots,mobile,meanHue) {
  const logs = new T.InstancedMesh(...trunk(),roots.length)
  // A grove on a distant ring needs fewer lobes. Decide this once, so
  // crowns do not pop or change shape as the eye travels.
  const counts = roots.map(([x,y,,h])=>Math.hypot(x,y)<90+2*h ? (mobile ? 7 : 11) : (mobile ? 4 : 6))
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
    const spread = (.91+.22*random())*(counts[i]<7 ? 1.2 : 1)
    for (let j=0;j<counts[i];j++,k++) {
      const [angle,radius,rise] = forks[j] || [j*2.4,.04+random()*.19,j===3 ? .77 : .46+.37*random()]
      const a = angle+spin
      obj.position.set(x+h*radius*Math.cos(a),z+h*rise,-y+h*radius*Math.sin(a))
      obj.rotation.set(-.16-random()*1.18,Math.PI/2-a,random()*tau,'YXZ')
      obj.scale.setScalar(h*(.49+random()*.18)*spread*(j<4 ? 1 : .79))
      obj.updateMatrix()
      leaves.setMatrixAt(k,obj.matrix)
      const sun = .5+.3535*(Math.sin(a)-Math.cos(a))
      const shade = .58+1.41*(rise-.5)+.21*sun
      leaves.setColorAt(k,tint.setHSL(hue,.36+random()*.17,density*shade*(.88+random()*.24)))
    }
  }
  logs.castShadow = leaves.castShadow = leaves.receiveShadow = true
  scene.add(logs,leaves)
}
