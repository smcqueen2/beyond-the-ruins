import {shingle} from './shingle.js'
import {footprints} from './footprints.js'
import {rainGround} from './rain-ground.js'
import {turfMargin} from './turf-margin.js'
import {ogmoreScatter} from './ogmore-scatter.js'

// Extend only Ogmore's own materials. The base surface library is shared
// with other castles whose ground datum and plan are different.
export function groundFinish(scene,images,reconstruction){
 shingle(scene,images)
 const floor=scene.children.find(o=>o.material?.surfaceId===0).material
 const wall=floor.onBeforeCompile
 floor.onBeforeCompile=(shader,renderer)=>{
  wall.call(floor,shader,renderer)
  shader.uniforms.builtPhase=reconstruction
  shader.fragmentShader='uniform float builtPhase;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   // The revealed low platforms were textured as vertical stonework.
   // Give their upper surfaces a continuous weathered, mossy finish.
   if(builtPhase<.7){
    float exposed=1.-smoothstep(.0,.7,builtPhase);
    float upward=smoothstep(.74,.98,(N*mat3(viewMatrix)).y);
    float top=exposed*upward*(1.-smoothstep(10.05,10.2,P.y));
    vec3 chips=texture2D(grainMap,P.xz*mat2(.34,.18,-.18,.34)).rgb;
    float bloom=texture2D(grainMap,P.xz*.104+.27).r;
    float moss=smoothstep(.34,.63,bloom+.47*chips.g);
    vec3 crust=chips*mix(vec3(.66,.72,.74),vec3(.29,.49,.21),moss);
    diffuseColor.rgb=mix(diffuseColor.rgb,crust,top*.88);
   }
   #include <roughnessmap_fragment>`)
 }
 const m=scene.children.find(o=>o.material?.map===images['leafy_grass-Diffuse']).material
 const prior=m.onBeforeCompile
 const traces=footprints(scene,images.contact)
 m.onBeforeCompile=(s,r)=>{
  prior.call(m,s,r)
  Object.assign(s.uniforms,traces,{builtPhase:reconstruction})
  s.fragmentShader='uniform float builtPhase,yardPresent,roomsPresent,housePresent;\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader
   // Continue the wheel tracks past the gate and let them fade into turf.
   .replace(/float trail=.*;\s*float rut=.*;/,`
   float trail=9.,lane=0.,rut=0.,fadeOut=0.;
   if(p.y< -17. && p.y> -104. && abs(p.x-p.y-12.)<25.){
    float gateTurn=smoothstep(37.,47.,-p.y);
    fadeOut=smoothstep(55.,97.,-p.y);
    float run=dot(p+vec2(30.,43.5),mix(vec2(.8575,-.5145),vec2(.7214,-.6925),gateTurn));
    float twist=sin(.122*p.y-.36);
    trail=abs(run+.103*sin(.48*p.y)+gateTurn*((.44+fadeOut*2.6)*twist-.21)+.29*(tuft-.15));
    lane=smoothstep(-104.,-66.,p.y)*(1.-smoothstep(-21.,-17.,p.y));
    rut=(1.-smoothstep(.034,.146+.21*tuft+.15*broken,abs(trail-.792)))*lane;
    // The old road mask ends just beyond the bank. Feather the valley side
    // of the turn into that mask while keeping the two intersecting paths.
    float outer=smoothstep(44.,53.,-p.y)*(1.-smoothstep(3.,6.,trail));
    float width=1.85-.75*fadeOut+.17*twist;
    float edge=trail+1.31*(tuft-.14)+.7*(broken-.17)+.63*(gravel.g-.085);
    float tread=1.-smoothstep(width-.61,width+.58,edge);
    blend=mix(blend,smoothstep(.02,.96,tread*lane),outer);
   }`)
   // Fade distant wear where the stepping stone path reaches the meadow.
   .replace(/float lane=smoothstep.*;/,'blend*=1.-smoothstep(63.,83.,p.y)*smoothstep(59.,72.,-p.x);')
   .replace('float wheel=','float wheel=yardPresent*')
   .replace('float walked=','float walked=yardPresent*')
   .replace('texture2D(contact,vMapUv*(3.7*7./1024.)+.5).r','contactLight')
   .replace('vec3 earth=mix(grass,soil,blend)',`
   vec3 traces=texture2D(contact,p*(7./1024.)+.5).rgb;
   // The outer house is west of the keep. Its eaves and threshold traces
   // must follow the layer toggle and disappear with the reconstruction.
   float byHouse=1.-smoothstep(-21.,-16.,p.x);
   float built=smoothstep(.15,.85,builtPhase);
   float contactLight=traces.r*mix(1.,traces.g,mix(yardPresent,housePresent*built,byHouse));
   // Long cool swathes of growth follow the steep sides of the ditch.
   // The narrow cuts between them catch darker grit and glancing light.
   vec2 bank=mat2(.799,-.602,.602,.799)*p;
   float furrow=texture2D(map,bank*vec2(.18,.061)+.19*tuft).r;
   float bankSlope=smoothstep(.032,.175,slope)*(1.-smoothstep(22.,46.,length(p-vec2(1.,-8.))));
   float dampCut=smoothstep(.112,.37,furrow+.49*localCover);
   float cut=bankSlope*smoothstep(.32,.56,localCover+.52*tuft+.45*furrow);
   grass*=mix(vec3(1.),mix(vec3(.47,.69,.85),vec3(.94,1.03,.94),dampCut),bankSlope);
   grass*=mix(vec3(1.),vec3(.8,.93,1.07),.81*closeUp);
   blend=max(blend,.71*cut);
   soil*=mix(vec3(1.),vec3(.62,.73,.76),bankSlope);
   if(trail<2.57){
    float track=smoothstep(21.,32.,-p.y)*(1.-smoothstep(1.22,2.57,trail))*lane;
    float compact=(1.-smoothstep(.15,.72,abs(trail-.792)+.26*localCover))*track;
    float growth=smoothstep(.17,.56,localCover+.63*tuft+.09*field+.24*broken);
    float grassEdge=track*(1.-compact)*(.39+.35*fadeOut);
    blend=max(blend*(1.-grassEdge*growth),compact*(.93-.39*fadeOut*growth));
    // Hoof traffic through the opening wears down the central strip.
    float mouth=1.-smoothstep(1.3,8.7,abs(p.y+43.5));
    float recovery=smoothstep(.07,.39,.82*tuft+.63*field+.21*localCover);
    blend=max(blend,(.65*mouth+.33*(1.-growth))*track);
    blend*=1.-.54*fadeOut*track*recovery;
    soil*=mix(vec3(1.),vec3(.76,.8,.83)+.18*growth-.1*compact,track);
    grass*=mix(vec3(1.),vec3(.77,.91,.85),track);
   }
   // Long grass comes back over the compacted ground when the yard empties.
   float court=1.-smoothstep(12.,19.,length(p-vec2(5.,8.)));
   float lawn=court*(1.-smoothstep(.02,.43,builtPhase));
   blend*=1.-lawn*mix(.51,.92,smoothstep(.07,.29,localCover+.19*tuft));
   float trackWear=(1.-traces.b)*mix(roomsPresent,housePresent,byHouse)*built;
   blend=max(blend,smoothstep(.14,.88,trackWear*(.81+.55*tuft+.38*localCover)));
   contactLight*=1.-.24*cut-.13*trackWear;
   compacted=max(compacted,max(cut*.61,trackWear*.68));
   // A coarse mip of the same grass scan gives patches of greener sward
   // several metres across. Keep that scale as the viewpoint moves. The
   // ground nearest the water and the working court have their own cover.
   float upland=smoothstep(.75,1.,vColor.g)*(1.-court);
   float pastureBed=textureLod(map,pasture*.39+.22,4.).r;
   float straw=smoothstep(.31,.59,pastureBed+.16*tuft+.14*furrow+.07*dry);
   grass*=mix(vec3(1.),mix(vec3(.4,.69,.94),vec3(1.05,1.03,.99),straw),upland);
   // Where the turf thins at a path edge, let scattered clumps encroach.
   // Follow the existing tread and keep its wheel runs open.
   float walkedEdge=upland*smoothstep(.05,.54,vColor.r)*(1.-smoothstep(.63,1.,vColor.r));
   float blades=smoothstep(.46,.74,localCover+.58*tuft+.28*furrow);
   blend*=1.-.86*walkedEdge*blades*(1.-compacted);
   float compression=smoothstep(.17,.76,vColor.r+.17*furrow);
   soil*=mix(vec3(1.),vec3(.66,.69,.72)+.29*blades+.19*straw-.12*compression,upland*(1.-.68*closeUp));
   vec3 earth=mix(grass,soil,blend)`)
 }
 rainGround(m,images['ground-nor_gl'],{
  soil:'blend',rut:'max(compacted,walked*.51)',
  cover:'smoothstep(.08,.81,vColor.g)',sky:'contactLight*relief',screen:true,
  turfMargin:turfMargin(new URLSearchParams(globalThis.location?.search).has('lite'))
 })
 ogmoreScatter(scene,images)
}
