import {Frame,span,rand as R,pi,option} from '@og/model.js'
import {grey,dress,strap,relief} from '@og/masonry.js'

export function dressCourt(site,{stone,tile,oak,dark,red,brass,iron,wool,gravel,shadow}){
  const hinges=[]
  for(const path of site.paths){
    const [x,y,X,Y,w,z=0,Z=0,type='road',leaf=0]=path
    if(leaf){
      const [a,b,c,d,H,h]=leaf>0?[x,y,X,Y,z,Z]:[X,Y,x,y,Z,z]
      const length=Math.hypot(c-a,d-b),dx=(c-a)/length,dy=(d-b)/length
      const l=Math.min(length,Math.abs(leaf)),r=l/length
      const u=a+dx*l,v=b+dy*l,far=H+(h-H)*r
      const id='deck'+hinges.length
      hinges.push({id,a,b,H,dx,dy})
      option(id)
      segment(a,b,u,v,w,H,far,type,true)
      option()
      if(length-l>.02)segment(u,v,c,d,w,far,h,type,false)
    }else segment(x,y,X,Y,w,z,Z,type,false)
  }
  function segment(x,y,X,Y,w,z,Z,type,leaf){
    const [f,l]=span([x,y],[X,Y])
    if(type==='road')return // Ground material follows the worn line.
    const height=t=>z+t*(Z-z)
    const bridge=type==='bridge',flight=type==='staircase'
    if(flight){
      const n=Math.max(1,Math.round(Math.abs(Z-z)/.171)-1),pitch=l/n
      // Slightly staggered joints continue around the overhanging nose.
      // Butt the masonry under each slab and carry it down to the paving.
      const count=Math.max(1,Math.round(w/.76))
      for(let i=0;i<n;i++){
        const x=pitch*(i+.5)-l/2,top=height((i+1)/(n+1)),base=Math.min(z,Z)-.1
        f.box(stone,x,0,(base+top)/2-.014,pitch,w,top-base-.028,.86)
        const d=.5*pitch+.014,r=w/2+.024
        const joint=j=>j===0?-r:j===count?r:r*(2*(j+.19*Math.cos(i*3.13+j))/count-1)
        for(let j=0;j<count;j++){
          const a=joint(j)+.003,b=joint(j+1)-.003
          const face=[[x-d,a,top],[x+d,a,top],[x+d,b,top],[x-d,b,top]]
          relief(f,dress,face,.106,.011,.67+.098*Math.sin(1.52*i+2.47*j))
        }
      }
      return
    }
    const n=type==='steps'?Math.max(1,Math.round(Math.abs(Z-z)/.18)):Math.ceil(l/(bridge?.238:.52))
    for(let i=0;i<n;i++){
      const k=(i+.5)/n,u=l*(k-.5),h=height(k)
      const d=bridge?.173:type==='wallwalk'?Math.max(1,h+2):.75
      f.box(bridge?oak:stone,u,0,h-d/2,l/n-(bridge?.008:0),w,d,R(.76,1))
      if(!bridge)f.box(grey,u,0,h-.041,l/n-.005,w+.065,.093,R(.79,1))
      else for(const s of [-1,1])f.box(iron,u,s*(w/2-.27),h,.042,.04,.026)
    }
    if(leaf){
      // The leaf carries its own stiffeners and ironwork. The handrails
      // and piles stay on the fixed span as the timber deck turns.
      for(const s of [-1,1]){
        const v=s*(w/2-.27)
        f.beam([-l/2,v,z-.27],[l/2,v,Z-.27],.218,dark)
        f.beam([-l/2,v,z+.009],[l/2,v,Z+.009],.082,strap,.024)
        f.beam([-l*.45,v,z-.394],[l*.45,-v,Z-.394],.126,oak,.117)
        for(let j=0;j<7;j++){
          const a=j*pi*2/7,b=(j+1)*pi*2/7
          const p=t=>[-l/2+.064+.108*Math.cos(t),z-.06+.108*Math.sin(t)]
          f.prism(iron,[[-l/2+.064,z-.06],p(a),p(b)],v-.185,v+.185)
        }
      }
    }else if(bridge)for(const s of [-1,1]){
      const v=s*(w/2-.156)
      for(const h of [-.32,.54,1.013])f.beam([-l/2,v,z+h],[l/2,v,Z+h],h<0?.34:.103,dark)
      const count=Math.ceil(l/1.72)
      for(let j=0;j<=count;j++){
        const u=l*(j/count-.5),h=height(j/count)
        f.box(oak,u,v,h+.31,.154,.16,1.62)
        if(j%3===1)f.box(dark,u,v,h-2.14,.24,.26,4.12)
      }
    }
  }
  function band(g,rad,h,depth,mat,dy=1,width=.06){
    for(let j=0;j<16;j++){
      const p=a=>[rad*Math.cos(pi*a/8),dy*rad*Math.sin(pi*a/8),h]
      g.beam(p(j),p(j+1),width,mat,depth,R(.81,1))
    }
  }
  function drum(g,r,z,h){
    for(let i=0;i<14;i++){
      const b=g.sub(0,0,2*pi*i/14)
      b.box(oak,0,-r,z+h/2,.447*r,.062,h,R(.65,1))
    }
    g.box(dark,0,0,z+h-.038,r*1.536,r*1.536,.04)
    for(const f of [.08,.33,.74,.92])band(g,r+.026,z+h*f,.057,strap,1,.031)
  }
  for(const [type,x,y,a=0,z=0] of site.details||[]){
    const f=new Frame(x,y,a*pi/180)
    if(type==='well'){
      f.box(shadow,0,0,z+.051,1.3,1.3,.074)
      for(let i=0;i<4;i++)for(let j=0;j<14;j++){
        f.sub(0,0,pi*(j+i*.5)/7).box(dress,0,-.83,z+.116+i*.225,.389,.35,.215,R(.7,1))
      }
      for(let s of [-1,1])f.box(dark,s*.97,0,z+1.42,.163,.18,2.84)
      f.box(oak,0,0,z+1.96,2.51,.208,.203)
      f.box(dark,0,0,z+1.14,.031,.033,1.57)
      for(let s of [-1,1])f.face(tile,[[-1.44,s*.98,z+2.52],[1.44,s*.98,z+2.52],[1.44,0,z+3.17],[-1.44,0,z+3.17]])
    }else if(type==='barrels'){
      drum(f,.317,z,.913)
      drum(f.sub(.45,.61),.286,z,.72)
      drum(f.sub(-.36,.68),.231,z,.611)
    }else if(type==='flag'){
      f.box(oak,0,0,z+2,.091,.091,4.33)
      option('streamer')
      const p=(i,v)=>[i*.148,.123*Math.sin(i*.89+v),z+4.05-.92*v-.014*i]
      for(let j=0;j<14;j++)f.face(j%7===1?wool:red,[p(j,0),p(j+1,0),p(j+1,1),p(j,1)])
      option()
    }else if(type==='cross'){
      f.box(grey,0,0,z+.2,.68,.68,.4)
      f.box(dress,0,0,z+1.23,.203,.208,1.92)
      f.box(dress,0,0,z+1.71,1.014,.215,.194)
    }else if(type==='fire'){
      band(f,.63,z+.113,.22,grey,1,.2)
      for(let j=0;j<7;j++)f.beam([.41*Math.cos(j),.41*Math.sin(j),z+.07],[0,0,z+.53],.124,dark)
      f.box(red,0,0,z+.21,.34,.32,.28)
    }else if(type==='cart'){
      for(let i=-3;i<=3;i++)f.box(oak,i*.167,0,z+.677,.16,2.082,.125)
      f.box(iron,0,0,z+.594,1.7,.131,.128)
      for(const s of [-1,1]){
        const g=f.sub(s*.75,0,pi/2)
        for(let j=0;j<14;j++){
          const p=i=>[.572*Math.cos(pi*i/7),0,z+.604+.572*Math.sin(pi*i/7)]
          g.beam(p(j),p(j+1),.083,dark,.12)
          g.beam([0,0,z+.604],p(j),.044,oak)
        }
        for(let j=0;j<3;j++)f.box(oak,s*.58,0,z+.83+j*.157,.077,2.073,.15)
        f.beam([s*.482,.91,z+.582],[s*.476,-2.83,z+.192],.093,dark)
      }
      drum(f,.274,z+.75,.79)
    }else if(type==='boat'){
      for(let i=0;i<10;i++)for(const s of [-1,1]){
        const p=(j,h)=>[(j-5)*.58,s*Math.sin(j*pi/10)*(.47+.52*h),z-.15+.62*h+.24*((j-5)/5)**2]
        for(let k=0;k<5;k++)f.face(oak,[p(i,k/5),p(i+1,k/5),p(i+1,(k+1)/5),p(i,(k+1)/5)],R(.59,.93))
        if(i%2===1)f.box(dark,(i-5)*.58,0,z+.34,.214,1.8*Math.sin(i*pi/10),.075)
      }
    }else if(type==='tent'||type==='market'){
      const tent=type==='tent'
      for(const s of [-1,1]){
        for(const u of [-1,1])f.box(oak,u*1.56,s*1.04,z+1.069,.086,.086,2.138)
        for(let j=-5;j<5;j++){
          const x=j*.35,X=x+.351
          f.face(tent||j%2?wool:red,[[x,s*1.29,z+2.06],[X,s*1.29,z+2.06],[X,0,z+2.83],[x,0,z+2.83]])
        }
        if(tent)f.box(wool,0,s*1.045,z+1,3.21,.028,2.13)
      }
      if(!tent){
        f.box(oak,0,-.56,z+.832,2.846,.69,.098)
        for(const s of [-1,1])f.box(dark,s*1.26,-.56,z+.401,.15,.63,.823)
        for(let i=-3;i<=3;i++)drum(f.sub(i*.317,-.56),R(.078,.129),z+.884,R(.2,.35))
      }
    }
  }
  return hinges
}
