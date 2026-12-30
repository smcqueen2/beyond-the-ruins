// Use a coarser, modern surface for the wider setting. Keep the authored
// support under the monument and its approaches. All positions in metres.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ringPoint} from '../../heritage/rings.mjs'

const clamp=n=>Math.min(1,Math.max(0,n))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const distances=[165,170,177,185,191,198,206,215,225,236,248,261,275,290,307,326,
  347,370,395,423,454,488,525,566,611,660,713,770,831,895,963,1028,1084,1140]

export function setting(grid,id,local,{start,end,level=2,scale=1,shape=(x,y,h)=>h}) {
  const dtm=JSON.parse(readFileSync(new URL('./'+id+'-dtm.json',import.meta.url)))
  const {size,spacing,firstEast,firstNorth,decimetres}=dtm
  assert.equal(size,301)
  assert.equal(spacing,8)
  assert.equal(decimetres.length,size**2)
  assert(decimetres.every(Number.isFinite))
  assert.equal(grid.crs,'EPSG:27700')
  assert(Math.abs(firstEast+1200-grid.east)<=4 && Math.abs(firstNorth-1200-grid.north)<=4)
  const n=grid.size-1, half=n*grid.step/2
  assert(start>0 && start<half && start<end)
  function relief(x,y) {
    const u=(grid.east+x-firstEast)/spacing, v=(firstNorth-grid.north-y)/spacing
    const i=Math.floor(u), j=Math.floor(v)
    assert(i>=0 && i+1<size && j>=0 && j+1<size)
    const row=r=>decimetres[r*size+i]*(1-(u-i))+decimetres[r*size+i+1]*(u-i)
    const surface=(row(j)*(1-(v-j))+row(j+1)*(v-j))*.1
    return Math.max(-2,(surface-level)*scale)
  }
  function landscape(x,y) {
    const r=Math.max(Math.abs(x),Math.abs(y))
    if (r<=start) return local(x,y)
    if (r>=1140) return 0
    // Smooth off narrow features, including some later engineering works.
    const mean=(4*relief(x,y)+relief(x-14,y)+relief(x+14,y)+relief(x,y-14)+relief(x,y+14))/8
    const blend=smooth((r-start)/(end-start))
    const near=r>=end ? 0 : local(x,y)*(1-blend)
    return (near+shape(x,y,mean)*blend)*smooth((1140-r)/170)
  }
  grid.source+=' Outer relief blends in generalised modern Welsh Government LiDAR from DataMapWales, 8 m overview, https://datamap.gov.wales/maps/lidar-data-download/. Indicative shore and tidal levels.'
  grid.licence='Original interpretation CC BY-SA 4.0. Contains public sector information licensed under the Open Government Licence v3.0. Welsh Government and Natural Resources Wales. https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/'
  grid.heights=Array.from({length:grid.size**2},(_,i)=>{
    const x=(i%grid.size-n/2)*grid.step, y=(n/2-Math.floor(i/grid.size))*grid.step
    return Math.round(1000*landscape(x,y))/1000
  })
  grid.rings=distances.filter(r=>r>half).map(radius=>({radius,heights:Array.from({length:4*n},(_,i)=>
    Math.round(10*landscape(...ringPoint(n,i,radius)))/10)}))
}
