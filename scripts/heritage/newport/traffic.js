import * as T from 'three'
import {routes,period} from './routes.mjs'

// Seconds into each journey at scene time zero. Stagger the vehicles to
// leave gaps for joining traffic, including where the slips narrow to one
// lane. The whole timetable repeats, so the gaps never drift out of sync.
const phases={
  westbound:[.2,6.2,12,18.8,21.8,24.6,27.2,29.4,33.2,37.6,42.4,45.4,50.2,55,57.2],
  eastbound:[5.8,9.8,11.8,17.2,24,27.2,31.8,36.8,40.4,48.6,52,55.2,57.4,59.6],
  northbound:[2.2,3.2,16.4,24.6,37.6,44.4,51,53.2,54.6,56],
  southbound:[3,6.2,7.8,18.2,24.2,30.2,39.4,43.4,48.6,58],
  bridgeSouth:[3.8,10.4,19.4,28.8,32,41,46.2,50.8,59.2],
  westNorth:[5.4,8.6,12.8,18.8,29.4,34,39.4,46.8,56.8],
  northBridge:[4,14,21,28,36.8,40.4,44.8,55.2,59.8],
  southWest:[1,6.8,13.2,22.6,28.2,32,36.8,42.8,49.4],
  cuttingUp:[2.2,6.6,11.2,14,16.4,21,25.6,29.6,34.2,38.8,42,45.2,48.4,52.4,55,57.6],
  cuttingDown:[2.6,5.6,8.8,12.6,17.4,22.4,26.4,30.2,34,38.2,42.4,47.4,50.4,53.4,59.4],
  outsideUp:[9,11,19.4,30.4,40.4,47.4],
  outsideDown:[11.8,13.4,34.2,36.4,52.8,54.8],
  rodney:[9,25.6,58],
  shopsUp:[8,29,48],shopsDown:[16,39,55],
  terraceNorthWest:[4,22,43],terraceNorthEast:[13,34,55],
  terraceSouthWest:[8,37],terraceSouthEast:[21,48]
}

const paint=['#cf4837','#dadddb','#374a63','#5c7c93','#272f36','#bbbfc5','#faf7e6','#436e75','#77312a','#949598']
function car({box,beam,solid,lite}) {
  const ring=(a,b,w,h)=>[[a,-w,h],[b,-w,h],[b,w,h],[a,w,h]]
  box(0,0,.019,4.4,2,.012,'#303233')
  box(0,0,.19,4.18,1.83,.63,'#ffffff')
  solid(ring(-1.86,1.31,.86,.81),ring(-1.32,.52,.72,1.41),'#314455')
  box(-.4,0,1.405,1.9,1.5,.086,'#ffffff')
  for(const side of [-1,1]) {
    for(const u of [-1.3,1.33]) box(u,side*.84,.01,.61,.24,.53,'#23272a')
    if(lite) continue
    box(-2.1,side*.6,.57,.06,.39,.17,'#c53322')
    box(2.09,side*.6,.58,.06,.48,.15,'#ebe8ce')
    beam([-.48,side*.86,.81],[-.48,side*.73,1.43],.09,.09,'#ffffff')
  }
  if(!lite) box(-2.1,0,.32,.04,.5,.14,'#e7b442')
}

function bus({box}) {
  box(0,0,.019,11.2,2.7,.012,'#2d3032')
  box(0,0,.2,10.9,2.48,1.14,'#aa4528')
  box(0,0,1.34,10.85,2.46,1.29,'#273945')
  box(0,0,2.63,10.95,2.5,.28,'#f3dfc4')
  box(0,0,2.91,3.2,1.57,.17,'#999790')
  for(const side of [-1,1]) {
    for(let j=-4;j<5;j+=1.5) box(j,side*1.21,1.32,.084,.1,1.36,'#42515b')
    for(const axle of [-3.55,3.55]) box(axle,side*1.14,.01,.9,.35,.58,'#24262a')
    box(-5.46,side*.92,.72,.05,.34,.22,'#e53822')
    box(5.46,side*.92,.72,.05,.34,.22,'#ebe8ce')
  }
}

export function traffic(kit) {
  const paths=routes()
  const cars=Object.entries(phases).flatMap(([key,times])=>times.map(start=>({path:paths[key],start})))
  car(kit)
  const fleet=kit.batch('Cars',false,cars.length)
  bus(kit)
  const coach=kit.batch('Bus',false,1)
  // Tint only the white bodywork. Windows, wheels, lights and the moving
  // contact patches keep their own colours. Leave the shadow atlas static.
  fleet.material=new T.MeshStandardMaterial({vertexColors:true})
  fleet.material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',
      '#include <color_vertex>\n if(color.r<1.0) vColor.xyz=color.xyz;')
  }
  for(let i=0;i<cars.length;i++) fleet.setColorAt(i,new T.Color(paint[(i*3+Math.floor(i/7))%paint.length]))
  for(const mesh of [fleet,coach]) {
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
  }
  const pose=new T.Matrix4(),pitch=new T.Matrix4(),p=[],a=[],b=[]
  function place(mesh,i,path,t) {
    path(t,p)
    path(Math.max(0,t-.16),a)
    path(Math.min(period,t+.16),b)
    const dx=b[0]-a[0],dy=b[1]-a[1]
    pose.makeRotationY(Math.atan2(dy,dx))
    pose.multiply(pitch.makeRotationZ(Math.atan2(b[2]-a[2],Math.hypot(dx,dy))))
    pose.setPosition(p[0],p[2],-p[1])
    mesh.setMatrixAt(i,pose)
  }
  let last
  function update(seconds) {
    if(seconds===last) return
    last=seconds
    for(let i=0;i<cars.length;i++) {
      const {path,start}=cars[i]
      place(fleet,i,path,(seconds+start)%period)
    }
    place(coach,0,paths.eastbound,(seconds+21.7)%period)
    fleet.instanceMatrix.needsUpdate=coach.instanceMatrix.needsUpdate=true
  }
  update(0)
  return update
}
