// Recreate the atlas from the CC0 Rocks Ground 08 JPEGs by Rob Tuytel.
// Download rocks_ground_08_{diff,ao,disp,nor_gl}_2k.jpg from Poly Haven
// into one directory and pass its path to this script from threejs/.
import sharp from 'sharp'
import {join} from 'node:path'
import {writeFile} from 'node:fs/promises'

const width=1024,pad=width/32,n=width-2*pad
async function layer(key,grey=false,blur=0){
 const image=sharp(join(process.argv[2],'rocks_ground_08_'+key+'_2k.jpg')).resize(n,n)
 if(grey)image.greyscale()
 if(blur)image.blur(blur)
 return image.raw().toBuffer()
}
const [ink,ao,h,bed,normal]=await Promise.all([
 layer('diff'),layer('ao',true),layer('disp',true),layer('disp',true,14),layer('nor_gl')
])
const atlas=Buffer.alloc(width*width*6)
const byte=x=>Math.max(0,Math.min(255,Math.round(x)))
// Tile a narrow border around each image. Filtering across a repeat
// must see the opposite edge, never the other half of the atlas.
for(let y=0;y<width;y++)for(let x=0;x<width;x++){
 const i=(y*width+x)*3,j=((y+n-pad)%n)*n+((x+n-pad)%n),k=i+width*width*3
 const shadow=Math.min(1.12,ao[j]/188)
 for(let c=0;c<3;c++)atlas[i+c]=byte(ink[3*j+c]*(.19+.81*shadow))
 // Remove the scan's small mean tilt and long-wave drift. Preserve the
 // taller clods so water can stand around them without hiding their tops.
 atlas[k]=byte(normal[j*3]-12)
 atlas[k+1]=byte(normal[j*3+1]-11)
 atlas[k+2]=byte(128+(h[j]-168)*.8+(h[j]-bed[j])*1.8+(ao[j]-181)*.26)
}
const bytes=await sharp(atlas,{raw:{width,height:width*2,channels:3}})
 .jpeg({quality:95,chromaSubsampling:'4:4:4'}).toBuffer()
await writeFile('assets/ground-nor_gl.jpg',bytes)
