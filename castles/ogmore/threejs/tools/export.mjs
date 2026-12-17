import fs from 'node:fs'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
const require=createRequire(import.meta.url)
globalThis.ASSETS={land:fs.readFileSync('assets/land.bin').toString('base64')}
const src=buildSync({stdin:{contents:`
import {census,apertures} from './src/courses.js'
import {castle} from './src/castle.js'
import {collect} from './src/model.js'
import {height} from './src/land.js'
const polygons=[]
collect((id,zone,m,p,c)=>polygons.push([id,zone,m.surfaceId,p.map(v=>[v.x,-v.z,v.y]),c.r]))
castle()
const grid=[]
for(let y=-35.5;y<=36.5;y++)for(let x=-35.5;x<=36.5;x++)grid.push([x,y,height(x,y)])
module.exports={polygons,grid,census,apertures}
`,resolveDir:process.cwd()},bundle:true,platform:'node',write:false,packages:'external'}).outputFiles[0].text
const out={}
new Function('module','require',src)(out,require)
fs.writeFileSync('reports/construction.json',JSON.stringify({census:out.exports.census,apertures:out.exports.apertures},null,2))
const json=JSON.stringify(out.exports)
fs.writeFileSync('work/scene.json',json)
console.log(out.exports.polygons.length,createHash('sha256').update(json).digest('hex'))
