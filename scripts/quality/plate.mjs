// Keep both visitor interfaces in the comparison. Add small canvas-only
// desktop pairs below, in guide order, to locate a suspect stop quickly.
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {root} from '../community/content.mjs'
const sharp=createRequire(join(root,'castles/ogmore/threejs/package.json'))('sharp')

// The 25 ward tours have the same dark, nearly full-width reading sheet.
// Locate its leading edge in the actual reconstructed portrait capture.
// Refuse to measure a different UI without a new visual calibration.
export async function sheetTop(file){
  const {data,info:{width,height}}=await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject:true})
  const left=Math.round(.08*width)
  let run=0
  for(let y=Math.floor(.4*height);y<.64*height;y++){
    let dark=0
    for(let x=left;x<width-left;x++){
      const i=3*(y*width+x),r=data[i],g=data[i+1],b=data[i+2]
      if(r<36&&g>15&&g<53&&b<51&&g>r+6)dark++
    }
    run=dark>.9*(width-2*left)?run+1:0
    if(run===6){
      const css=(y-5)*763/height
      if(Math.abs(css-398)<5)return +css.toFixed(2)
      break
    }
  }
  throw Error('Inspect reading panel edge before projecting threshold in '+file)
}
export async function plate(folder,site,target){
  const {id,desktop}=site
  const cells=[]
  const add=async(file,left,top,width,height)=>{
    const input=await sharp(join(folder,file)).resize(width,height,{fit:'contain',background:'#10201c'}).png().toBuffer()
    cells.push({input,left,top})
  }
  for(const [i,era] of ['present','past'].entries()){
    await add(id+'-phone-'+era+'.webp',i*333,0,329,610)
    await add(id+'-desktop-'+era+'.webp',666,i*307,485,303)
  }
  const width=1151, n=desktop.rows.length, cell=Math.min(156,Math.floor(width/n))
  const left=Math.floor((width-n*cell)/2)
  const h=Math.round((cell-2)*.625)
  for(const [i,row] of desktop.rows.entries()){
    for(const [j,era] of ['ruin','castle'].entries()){
      const file=[id,'desktop',row.key,era].join('-')+'.jpg'
      await add(join('samples',file),left+i*cell,620+j*(h+2),cell-2,h)
    }
  }
  await sharp({create:{width,height:622+2*h,channels:3,background:'#10201c'}})
    .composite(cells).webp({quality:82}).toFile(target)
}
