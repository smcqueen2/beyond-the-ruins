import * as T from 'three'

// The stepped rock under Montgomery's well tower is represented by
// three nested shelves and five blocks in scene.mjs. The outcrop is
// conjectural. Use those same footprints for the joints and shoulders.
export function greenstone(site,land,compact){
  if(site.id!=='montgomery')return
  const shelves=[]
  for(const [poly,base,top,kind] of site.solids){
    if(kind!=='rock'||!poly.every(([x,y])=>x< -8&&y>=32))continue
    const boss=poly.length===5&&base===-3
    if(!boss&&(poly.length!==15||top>=0))continue
    const edges=poly.map(([x,y],i)=>{
      const [x1,y1]=poly[(i+1)%poly.length],a=x1-x,b=y1-y
      return {x,y,a,b,scale:1/(a*a+b*b)}
    })
    const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1])
    shelves.push({edges,boss,top,left:Math.min(...xs),right:Math.max(...xs),
      start:Math.min(...ys),end:Math.max(...ys)})
  }
  if(shelves.length!==8)return
  shelves.sort((a,b)=>b.top-a.top)

  // The crag fits entirely on the uniform part of the terrain grid.
  // Match its diagonal here. Calling the scenery contact sampler would
  // also recompute roads, ditches and shore distance for every vertex.
  const {position:p,normal:slope,color:shade}=land.land.geometry.attributes
  const n=Math.sqrt(p.count),mid=(n-1)/2,step=p.getX(mid+1)
  function ground(x,y,attr=p,k=1){
    const u=mid+x/step,v=mid+y/step,i=Math.floor(u),j=Math.floor(v)
    const a=i+n*j,b=u-i,c=v-j
    return attr.getComponent(a,k)*(1-max(b,c))+attr.getComponent(a+(b>c?1:n),k)*Math.abs(b-c)
      +attr.getComponent(a+n+1,k)*min(b,c)
  }

  function outside(x,y,edges){
    let inside=false,nearest=Infinity
    for(const e of edges){
      const u=x-e.x,v=y-e.y
      if((v>0)!==(v>e.b)&&u<e.a*v/e.b)inside=!inside
      const t=Math.max(0,Math.min(1,(u*e.a+v*e.b)*e.scale))
      nearest=Math.min(nearest,(u-e.a*t)**2+(v-e.b*t)**2)
    }
    return inside?0:Math.sqrt(nearest)
  }
  const spacing=compact?.41:.27,cols=Math.ceil(26/spacing),rows=Math.ceil(41/spacing)
  const pos=[],uv=[],tone=[],wear=[],index=[],cells=new Int32Array((cols+1)*(rows+1))
  const heights=new Float32Array(cells.length),soil=new Float32Array(cells.length)
  const {sin,cos,min,max}=Math
  const {smoothstep}=T.MathUtils
  let state=408
  const random=()=>((state=Math.imul(1664525,state)+1013904223)>>>0)/4294967296
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const k=j*(cols+1)+i,x=-35+i*spacing,y=29+j*spacing
    const floor=soil[k]=ground(x,y)
    let high=floor-.16
    const joint=sin(2.3*x+.5*y+.94*sin(.7*y))
    const ledge=.16*sin(.96*y+.42*x)+.11*cos(1.24*x-.45*y)+.09*joint
    const dip=2.54+.36*cos(.76*x+1.24*y)+.28*sin(.6*y+1.8*x)
    const spur=.13*cos(1.24*y-.87*x)+.16*joint
    const grain=.13*(random()-.5)
    for(const shelf of shelves){
      const lip=shelf.top+(shelf.boss?.255:.31)+ledge+grain
      const cap=max(shelf.top+.12,lip)
      if(cap<=high)continue
      const reach=.82+(cap-high)/dip
      if(x<shelf.left-reach||x>shelf.right+reach||y<shelf.start-reach||y>shelf.end+reach)continue
      const d=outside(x,y,shelf.edges)
      // Clear the sharp lip even where one triangle spans the corner.
      // Vary the dip lower down, exposing short shelves between faces.
      const r=max(0,d-.43-spur*smoothstep(d,.45,1.16))
      high=max(high,cap-r*dip)
    }
    // The courtyard and timber range are behind the crest.
    if(x> -10||x> -18&&y>52)high=min(high,-.22)
    heights[k]=max(floor-.16,min(1.34,high))
  }
  function vertex(k){
    if(cells[k])return cells[k]-1
    const x=-35+(k%(cols+1))*spacing,y=29+Math.floor(k/(cols+1))*spacing,z=heights[k]
    const patch=.13*sin(x*2.15+y*.53+sin(y))+.08*cos(3.8*y-.32*x)
    const value=(.87+patch+.16*random())*(.85+.15*smoothstep(z,-7,-1))
    pos.push(x,z,-y)
    uv.push(x*.25,y*.25)
    tone.push(value*.93,value,value*.94)
    wear.push(0,0)
    cells[k]=pos.length/3
    return cells[k]-1
  }
  function face(a,b,c){
    if(heights[a]<=soil[a]&&heights[b]<=soil[b]&&heights[c]<=soil[c])return
    index.push(vertex(a),vertex(b),vertex(c))
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=j*(cols+1)+i,b=a+cols+1
    face(a,a+1,b+1)
    face(a,b+1,b)
  }
  if(!index.length)return
  const g=new T.BufferGeometry()
  g.setIndex(index)
  for(const [name,data,n] of [['position',pos,3],['color',tone,3],['wear',wear,2],['uv',uv,2]]){
    g.setAttribute(name,new T.Float32BufferAttribute(data,n))
  }
  g.computeVertexNormals()
  // The two grids intersect at a shallow angle along the lower scarp.
  // Bring back the turf's slope and shade at the seam to avoid a sharp
  // cut-out edge, particularly on the coarser phone grid.
  const {normal,color}=g.attributes
  function blend(target,source,i,x,y,weight){
    for(let c=0;c<3;c++){
      const terrain=source?ground(x,y,source,c):1
      target.setComponent(i,c,T.MathUtils.lerp(target.getComponent(i,c),terrain,weight))
    }
  }
  for(let k=0;k<cells.length;k++){
    const i=cells[k]-1
    if(i<0)continue
    const weight=1-smoothstep(heights[k]-soil[k],.08,1.28)
    if(!weight)continue
    const x=pos[i*3],y=-pos[i*3+2]
    blend(normal,slope,i,x,y,weight)
    blend(color,shade,i,x,y,weight)
  }
  g.normalizeNormals()
  const rock=new T.Mesh(g,land.land.material)
  rock.name='Well tower crag'
  rock.castShadow=rock.receiveShadow=true
  land.land.add(rock)
  return rock
}
