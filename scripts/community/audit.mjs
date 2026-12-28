// Local inventory only. Never print paths, metadata values, identities or Git stderr.
// No remote requests or credential scanning. Use GitHub secret scanning separately.
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const limit = 64 * 1024 * 1024
const names = new Set()
const git = (args, input) => execFileSync('git', args, {
  cwd: root, env: { ...process.env, GIT_NO_LAZY_FETCH:'1', GIT_TERMINAL_PROMPT:'0' },
  windowsHide:true, maxBuffer:limit + 1024 * 1024, stdio:['pipe','pipe','pipe'], input
})
const lines = (args, input) => git(args,input).toString().trimEnd().split('\n').filter(Boolean)
function report() {
  return { text:0, images:0, video:0, other:0, oversized:0, missingOrLinked:0,
    userPaths:0, authorNameMatches:0, emailLike:0, sourceMapLinks:0, sourceMaps:0,
    logs:0, environmentOrKeyFiles:0, archives:0, exif:0, gpsIndicators:0, xmpOrIptc:0 }
}
function classify(path, counts) {
  if (/(?:^|\/)(?:\.env(?:\..*)?|\.dev\.vars.*|\.npmrc|\.netrc|\.wrangler(?:\/.*)?|id_rsa|.*\.(?:pem|key|p12|pfx))$/i.test(path)) counts.environmentOrKeyFiles++
  else if (/\.map$/i.test(path)) counts.sourceMaps++
  else if (/\.log(?:\.\d+)?$/i.test(path)) counts.logs++
  else if (/\.(?:zip|rar|7z|tgz|tar|tar\.gz|tar\.xz|bak|blend\d*)$/i.test(path)) counts.archives++
  else if (/\.(?:jpe?g|png|webp)$/i.test(path)) return 'images'
  else if (/\.(?:mov|mp4)$/i.test(path)) return 'video'
  else if (/\.(?:md|txt|[cm]?[jt]s|html?|py|css|ya?ml|json|svg|cmd|sh|ps1|xml|csv|toml|ini)$|(?:^|\/)(?:LICENSE|CODEOWNERS|_headers|_redirects)$/i.test(path)) return 'text'
  else counts.other++
}

// Inspect only TIFF tag IDs. Do not read coordinates, author fields or thumbnails.
function hasGpsTag(data, tiff) {
  if (tiff + 8 > data.length) return false
  const order = data.toString('ascii',tiff,tiff+2)
  if (!['II','MM'].includes(order)) return false
  const short = pos => order==='II' ? data.readUInt16LE(pos) : data.readUInt16BE(pos)
  const offset = order==='II' ? data.readUInt32LE(tiff+4) : data.readUInt32BE(tiff+4)
  const start = tiff + offset
  if (short(tiff+2)!==42 || start+2>data.length) return false
  const n = short(start)
  for (let i=0; i<n && start+4+i*12<=data.length; i++) {
    if (short(start+2+i*12)===0x8825) return true
  }
  return false
}
function inspect(data, type, counts) {
  counts[type]++
  if (type === 'text') {
    const s = data.toString()
    if (/(?:\b[a-z]:[\\/]+(?:users|documents and settings)[\\/]+|\/(?:Users|home)\/)[^\\/\s"'<>$]+/i.test(s)) counts.userPaths++
    if (s.includes('@') && /@[\w.-]{1,180}\.[a-z]{2,24}\b/i.test(s)) counts.emailLike++
    if (s.includes('sourceMappingURL') && /[#@]\s*sourceMappingURL\s*=/.test(s)) counts.sourceMapLinks++
    const lower = names.size ? s.toLowerCase() : ''
    for (const name of names) if (lower.includes(name)) { counts.authorNameMatches++; break }
    return
  }
  if (type === 'video') {
    if (data.includes('com.apple.quicktime.location') || data.includes(Buffer.from([169,120,121,122]))) counts.gpsIndicators++
    return
  }
  const jpeg = data.indexOf('Exif\0\0'), png = data.indexOf('eXIf'), webp = data.indexOf('EXIF')
  const tiff = jpeg>=0 ? jpeg+6 : png>=0 ? png+4 : webp>=0 ? webp+8 : -1
  if (tiff>=0) counts.exif++
  if ((tiff>=0 && hasGpsTag(data,tiff)) || data.includes('GPSLatitude') || data.includes('GPSLongitude')) counts.gpsIndicators++
  if (data.includes('xmpmeta') || data.includes('XMP ') || data.includes('Photoshop 3.0') || data.includes(Buffer.from('8BIM\x04\x04', 'latin1'))) counts.xmpOrIptc++
}
function local(base, paths) {
  const result = report()
  for (const path of paths) {
    const type = classify(path, result)
    if (!type) continue
    let target = base, info
    for (const part of path.split('/')) {
      target = join(target,part)
      info = lstatSync(target,{throwIfNoEntry:false})
      if (!info || info.isSymbolicLink()) break
    }
    if (!info?.isFile()) result.missingOrLinked++
    else if (info.size>limit) result.oversized++
    else inspect(readFileSync(target),type,result)
  }
  return result
}
function *walk(base, prefix='') {
  for (const e of readdirSync(join(base,prefix),{withFileTypes:true})) {
    if (e.isDirectory()) yield* walk(base,prefix+e.name+'/')
    else yield prefix+e.name
  }
}

function history() {
  const counts = report()
  // Read each reachable, named blob once. Limit the memory used by Git batches.
  const files = lines(['rev-list','--objects','--all']).filter(s=>s.includes(' '))
  const sizes = lines(['cat-file','--batch-check=%(objecttype) %(objectsize)'],
    files.map(s=>s.split(' ',1)[0]).join('\n')+'\n')
  let bytes = 0, batch = []
  function flush() {
    if (!batch.length) return
    const data = git(['cat-file','--batch'],batch.map(b=>b.id).join('\n')+'\n')
    let pos=0
    for (const {id, size, type} of batch) {
      const start = data.indexOf(10,pos)+1
      if (!start || data.toString('ascii',pos,start-1)!==id+' blob '+size) throw Error()
      inspect(data.subarray(start,start+size),type,counts)
      pos = start+size+1
    }
    bytes=0
    batch=[]
  }
  for (const [i,line] of files.entries()) {
    const [kind, length] = sizes[i].split(' ')
    if (kind==='missing') throw Error()
    if (kind!=='blob') continue
    const split=line.indexOf(' '), type=classify(line.slice(split+1),counts)
    if (!type) continue
    const size=Number(length)
    if (size>limit) { counts.oversized++; continue }
    if (bytes+size>limit || batch.length>=1000) flush()
    batch.push({id:line.slice(0,split), size, type})
    bytes+=size
  }
  flush()
  return counts
}

try {
  const quick = process.argv[2]==='--current'
  if (process.argv.length>(quick ? 3 : 2)) throw Error()
  const emails = new Set()
  for (const author of lines(['log','--all','--format=%an%x09%ae%n%cn%x09%ce'])) {
    const [name,email] = author.split('\t')
    if (name.trim().includes(' ') && !name.includes('[bot]')) names.add(name.trim().toLowerCase())
    if (email && !/noreply|@localhost$/i.test(email)) emails.add(email.toLowerCase())
  }
  const tracked = git(['ls-files','--cached','-z']).toString().split('\0').filter(Boolean)
  const staged = join(root,'_build/pages')
  const shallow = existsSync(resolve(root,lines(['rev-parse','--git-common-dir'])[0],'shallow'))
  const current = local(root,tracked)
  const pages = existsSync(staged) && lstatSync(join(root,'_build')).isDirectory() && lstatSync(staged).isDirectory()
    && ['index.html','ruin.html','about.html','credits.html','404.html'].every(name=>lstatSync(join(staged,name),{throwIfNoEntry:false})?.isFile())
    ? local(staged,walk(staged)) : 'Unavailable or incomplete. Wait for npm run build to finish.'
  console.log(JSON.stringify({
    commits:Number(lines(['rev-list','--count','--all'])[0]), shallow,
    multiWordIdentities:names.size, nonNoreplyAddresses:emails.size,
    tracked:current, distribution:pages, historyBlobs:quick ? 'Skipped (--current)' : history()
  },null,2))
  console.log('Review indicators privately. Heuristic checks do not establish privacy clearance. Use GitHub for secret scanning.')
} catch {
  console.error('Audit incomplete. Check local Git, checkout completeness and file access. No details disclosed.')
  process.exitCode=1
}
