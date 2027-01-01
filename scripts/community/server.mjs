import {createServer} from 'node:http'
import {createReadStream,readFileSync,statSync,realpathSync} from 'node:fs'
import {join,extname,resolve,sep} from 'node:path'
import assert from 'node:assert/strict'
const mime={html:'text/html; charset=utf-8',xml:'application/xml; charset=utf-8',css:'text/css',js:'text/javascript',json:'application/json',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',mp3:'audio/mpeg',mp4:'video/mp4',glb:'model/gltf-binary',ico:'image/x-icon',txt:'text/plain',woff2:'font/woff2'}
export async function serve(directory,port=8783) {
  const base=realpathSync(directory)
  const headers=readFileSync(join(base,'_headers'),'utf8').trim().split('\n').slice(1).map(s=>s.trim().split(/: (.+)/))
  const server=createServer((req,res)=>{
    try {
      assert(['GET','HEAD'].includes(req.method))
      const address=decodeURIComponent(new URL(req.url,'http://localhost/').pathname)
      assert(!/[\\:\x00]/.test(address))
      const file=realpathSync(resolve(base,'.'+address+(address.endsWith('/')?'index.html':'')))
      assert(file.startsWith(base+sep))
      const info=statSync(file)
      assert(info.isFile())
      for(const [name,value] of headers) if(name && value) res.setHeader(name,value)
      res.setHeader('Cache-Control','no-store')
      res.setHeader('Content-Type',mime[extname(file).slice(1)] || 'application/octet-stream')
      res.setHeader('Accept-Ranges','bytes')
      const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
      const start=match?Number(match[1]):0
      const end=match?.[2]?Math.min(Number(match[2]),info.size-1):info.size-1
      if(match) {
        if(start>end) { res.writeHead(416,{'Content-Range':'bytes */'+info.size}); return res.end() }
        res.statusCode=206
        res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+info.size)
      }
      res.setHeader('Content-Length',end-start+1)
      if(req.method==='HEAD'||!info.size) return res.end()
      createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
    } catch { res.writeHead(404); res.end('Missing page') }
  })
  await new Promise((done,fail)=>server.once('error',fail).listen(port,'127.0.0.1',done))
  return server
}
