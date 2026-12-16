import sharp from 'sharp'
import assert from 'node:assert/strict'

// The HD 4600 can return two one-level channel changes on the keep pass
// after a resolution switch. Check all channels and record the actual drift.
export async function comparePixels(a,b){
 const [before,after]=await Promise.all([a,b].map(img=>sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true})))
 for(const key of ['width','height','channels'])assert.equal(before.info[key],after.info[key])
 const {width,height,channels}=before.info
 let changed=0,peak=0
 const examples=[]
 for(let i=0;i<before.data.length;i++)if(before.data[i]!==after.data[i]){
  const step=Math.abs(before.data[i]-after.data[i])
  changed++
  peak=Math.max(peak,step)
  if(examples.length<4)examples.push({x:Math.floor(i/channels)%width,y:Math.floor(i/channels/width),channel:i%channels,step})
 }
 return {width,height,changed,peak,examples}
}
export function checkKeepReplay(delta){
 assert.ok(delta.changed<=2&&delta.peak<=1,JSON.stringify(delta))
}