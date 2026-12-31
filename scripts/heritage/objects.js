import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {local} from './placement.mjs'

// Conjectural moveable furnishings. The small components share one draw
// per site, with colours and wear baked into the vertices in local metres.
export function furnish(scene, placements, fit) {
  const work = []
  for (const p of placements) {
    if (!p.goods) continue
    const [x,y,z] = local(p,0,p.offset+.38)
    const transform = new T.Matrix4().makeRotationY(p.rotate*Math.PI/180).setPosition(x,z,-y)
    const oak=0x885131, dark=0x513222, iron=0x393632, clay=0xa95332
    function add(g,colour,u,h,v=0,angle=0) {
      const base = new T.Color(colour)
      const vertices = g.attributes.position
      const colors = []
      for(let i=0;i<vertices.count;i++) {
        const grain = Math.sin(13*vertices.getX(i)+39*vertices.getY(i)+73*vertices.getZ(i))
        const fade = Math.min(1,.58+2.8*(h+vertices.getY(i)))*(.96+.085*grain)
        colors.push(base.r*fade,base.g*fade,base.b*fade)
      }
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      g.rotateY(angle).translate(u,h,v)
      if (fit) {
        const metal = colour===iron || colour===0xa98550
        const ceramic = colour===clay || colour===0x7c452b
        const timber = [oak,dark,0x985835,0x723e23,0x985a36,0x814929].includes(colour)
        const upright = p.goods==='casks' || p.goods==='arrows' || (Math.abs(u)>.33 && h<.6)
        const kind = metal ? 2 : ceramic ? 3 : colour===0xcc863f ? 4 : timber ? Number(upright) : 5
        fit(g,kind,p,u,h,v)
      }
      g.applyMatrix4(transform)
      work.push(g.index ? g.toNonIndexed() : g)
    }
    function board(u,h,v,w,t,d,colour=oak,angle=0) {
      add(new RoundedBoxGeometry(w,t,d,1,.009),colour,u,h,v,angle)
    }
    function vessel(u,h,v,profile,colour) {
      const path=profile.map(([r,y])=>new T.Vector2(r,y))
      add(new T.LatheGeometry(path,18),colour,u,h,v)
    }
    function cask(u,v,s) {
      const profile=[[.243,0],[.267,.09],[.298,.42],[.267,.76],[.243,.87],[.222,.87],[.222,.847],[0,.847]]
      for(let i=0;i<16;i++) {
        const section=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r*s,h*s)),2,Math.PI*i/8,.392)
        add(section,[oak,0x985835,0x723e23][i%3],u,0,v)
      }
      for (const [r,h] of [[.27,.075],[.29,.26],[.29,.60],[.266,.79]]) {
        add(new T.CylinderGeometry((r+.008)*s,(r+.008)*s,.046*s,24,1,true),iron,u,h*s,v)
      }
      add(new T.CylinderGeometry(.024,.024,.021,10),dark,u+.08,.85*s,v+.05)
    }
    if (p.goods==='casks') {
      cask(-.211,.046,.93)
      cask(.277,-.066,.7)
    } else if (p.goods==='chest') {
      for(const s of [-1,1]) board(.34*s,fit ? .095 : .085,0,.118,.19,.47,dark)
      for(let i=0;i<4;i++) board(0,.207+i*.109,0,.918,.11,.486,i%2 ? oak : 0x814929)
      board(0,.665,0,.97,.072,.529,dark)
      for(const u of [-.338,0,.338]) {
        board(u,.707,0,.053,.018,.54,iron)
        for(const s of [-1,1]) board(u,u?.432:.555,s*.25,.05,u?.556:.286,.032,iron)
      }
      add(new T.TorusGeometry(.045,.007,5,16),0xa98550,0,.474,.278)
      if (fit) {
        board(0,.512,.266,.139,.161,.022,iron)
        for (const s of [-1,1]) for (const h of [.212,.406,.614]) {
          add(new T.SphereGeometry(.014,8,6),0xa98550,.338*s,h,.267)
        }
        for (const s of [-1,1]) add(new T.SphereGeometry(.014,8,6),0xa98550,.045*s,.565,.279)
      }
    } else if(p.goods==='arrows') {
      vessel(0,0,0,[[.144,0],[.155,.52],[.133,.52],[.12,.4],[0,.39]],dark)
      for(let i=0;i<13;i++) {
        const a=i*2.4, u=.115*Math.sin(a), v=.115*Math.cos(a), h=.8+.04*Math.cos(3*a)
        add(new T.CylinderGeometry(.006,.006,h,6).rotateZ(-u*.22),oak,u*.87,h/2,v)
        add(new T.ConeGeometry(.025,.118,4).scale(1,1,.23),0xd7c1a0,u,h-.06,v,a)
      }
      for (const h of [.053,.456]) add(new T.CylinderGeometry(.16,.16,.029,18),iron,0,h)
    } else {
      // Trestle table, about one metre long. The tiny letter and its wax
      // seal are deliberately blank. No inscription or heraldry is implied.
      for(const s of [-1,1]) {
        for(const t of [-1,1])board(.362*s,.38,.174*t,.07,.76,.064,dark)
        board(.362*s,.718,0,.092,.081,.53)
      }
      board(0,.226,0,.811,.074,.062)
      for(let i=-1;i<=1;i++)board(0,.789,.172*i,1.006,.054,.171,i?oak:0x985a36)
      if(p.goods==='writing') {
        board(-.104,.821,.008,.44,.009,.28,0xf1d79f,-.11)
        add(new T.CylinderGeometry(.032,.032,.014,14),0x9e251a,.03,.834,.106)
        vessel(.25,.816,-.082,[[.06,0],[.059,.095],[.04,.097],[.04,.074],[0,.074]],iron)
        add(new T.CylinderGeometry(.005,.003,.292,6).rotateZ(-.45),0xe3cfac,.3,1,-.08)
        add(new T.SphereGeometry(1,10,8).scale(.023,.121,.007).rotateZ(-.45),0xdeccad,.337,1.095,-.08)
      } else {
        const bread=p.goods==='bread'
        for(const [u,v] of [[-.31,.085],[-.096,-.093],[.06,.086]]) {
          if (bread) add(new T.SphereGeometry(1,16,9).scale(.117,.068,.093),0xcc863f,u,.866,v,u*3)
          else vessel(u,.816,v,[[.055,0],[.095,.064],[.1,.073],[.087,.073],[.045,.017],[0,.017]],clay)
        }
        vessel(.313,.816,-.03,[[.065,0],[.104,.078],[.102,.15],[.055,.204],[.067,.263],[.052,.263],[.046,.2],[0,.181]],0x7c452b)
        add(new T.TorusGeometry(.064,.013,6,16).scale(.79,1,1),0x7c452b,.404,.976,-.03)
        if (fit) for (const h of [.915,.931]) {
          add(new T.TorusGeometry(.104,.004,5,24).rotateX(Math.PI/2),0x7c452b,.313,h,-.03)
        }
      }
    }
  }
  const group = new T.Group()
  if (work.length) {
    const mesh = new T.Mesh(mergeGeometries(work),new T.MeshStandardMaterial({vertexColors:true,roughness:.82}))
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  scene.add(group)
  return group
}
