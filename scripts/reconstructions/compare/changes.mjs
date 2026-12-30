// Produce inspection panels for the 22 studies at this revision. The original
// gallery comes directly from Git, so retain the comparison commit locally.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {lstat,mkdir,readFile,writeFile} from 'node:fs/promises'
import {root,records} from '../../community/content.mjs'
import {captures} from './build.mjs'

const sharp=createRequire(join(root,'castles/ogmore/threejs/package.json'))('sharp')
const revision='a35dd6461ff2a9b4c21a93a439f80205bcaf070a'
const selection=[
  ['abergavenny','rebate'],
  ['aberystwyth','crossing'],
  ['beaumaris','cargo'],
  ['caernarfon','kings-gate'],
  ['caerphilly','mill'],
  ['carew','glass-in-waiting'],
  ['conwy','service'],
  ['dinas-bran','bridge'],
  ['dolbadarn','threshold'],
  ['dryslwyn','guest-hall'],
  ['ewloe','well'],
  ['holt','yard'],
  ['llandovery','gap'],
  ['llansteffan','lifting-room'],
  ['llawhaden','company'],
  ['loughor','turn'],
  ['newcastle-emlyn','thatch'],
  ['newport','kitchen'],
  ['oystermouth','hearth'],
  ['pembroke','oblique-gate'],
  ['tretower','pit'],
  ['weobley','guest']
]
const folder=join(root,'docs/realism/welsh-tours')
const all=new Map(records().map(row=>[row.site.id,row]))
await mkdir(folder,{recursive:true})
assert((await lstat(folder)).isDirectory())
const width=420, height=350, gap=4, band=40, full=width*3+gap*2
const headings=['Before · '+revision.slice(0,7),'Revised chapter','Imagined visit']
const header=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+full+'" height="'+band+'">'+
  headings.map((h,i)=>'<text x="'+(15+i*(width+gap))+'" y="27" font-family="Arial, sans-serif" font-size="19" fill="#fffdf5">'+h+'</text>').join('')+'</svg>')
for(const [id,key] of selection) {
  const row=all.get(id)
  assert(row.chapters.find(c=>c.key===key)?.encounter,id+' missing visit')
  const previous=execFileSync('git',['show',revision+':docs/realism/welsh-castles/'+id+'/'+key+'-desktop.webp'],
    {cwd:root,windowsHide:true})
  const prefix=join(captures,id+'-desktop-'+key+'-')
  const past=await readFile(prefix+'past.jpg')
  const visit=await readFile(prefix+'visit.jpg')
  const old=await sharp(previous).metadata()
  const stage=await sharp(past).metadata()
  const page=await sharp(visit).metadata()
  assert(old.width===1300 && page.width===1280 && page.height===800)
  const sources=[
    sharp(previous).extract({left:0,top:38,width:648,height:old.height-38}),
    sharp(past),
    sharp(visit).extract({left:0,top:page.height-stage.height,width:stage.width,height:stage.height})
  ]
  const background='#193932'
  const tiles=await Promise.all(sources.map(async (input,i)=>{
    const {data,info}=await input.resize(width,height,{fit:'contain',background}).raw().toBuffer({resolveWithObject:true})
    return {input:data,raw:info,left:i*(width+gap),top:band}
  }))
  const panel=await sharp({create:{width:full,height:height+band,channels:3,background}})
    .composite([{input:header,top:0,left:0},...tiles]).webp({quality:82}).toBuffer()
  const path=join(folder,id+'.webp')
  const file=await lstat(path).catch(error=>{if(error.code!=='ENOENT')throw error})
  assert(!file || file.isFile() && file.nlink===1,'Refusing linked review file')
  await writeFile(path,panel)
}
console.log(selection.length,'desktop comparison panels from',revision.slice(0,7),'and the reviewed captures')
