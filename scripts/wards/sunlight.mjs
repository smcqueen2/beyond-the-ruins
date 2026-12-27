// The directional light is fixed in world space. A camera-only move can
// reuse its last depth pass, including when the person models stay at the
// same level of detail. Reflections already borrow the same shadow map.
export function sunlight(scene,sun,canvas){
  let lastTime,lastLight,lastOpen,lastEra,valid=false
  const casters=[]
  let same=false,count=0
  function collect(object){
    if(!object.castShadow||!object.isMesh)return
    if(casters[count]!==object){
      casters[count]=object
      same=false
    }
    count++
  }
  canvas.addEventListener('webglcontextrestored',()=>{valid=false})
  return (time,light,open,era)=>{
    // A cut or a rebuild changes geometry even while the clock is
    // paused. Repaint throughout it and once at the final height.
    if(era!=='castle'&&era!=='ruin'){
      valid=false
      sun.shadow.autoUpdate=true
      return
    }
    same=valid&&time===lastTime&&open===lastOpen&&era===lastEra&&light===lastLight
    count=0
    // Model loads and swaps between near and distant figures may change
    // the casters even at the same instant. Compare their identities too.
    scene.traverseVisible(collect)
    sun.shadow.autoUpdate=!same||casters.length!==count||!sun.shadow.map
    casters.length=count
    lastTime=time;lastOpen=open;lastLight=light;lastEra=era
    valid=true
  }
}
