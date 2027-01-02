import assert from 'node:assert/strict'
import {copyFile, mkdtemp, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {detailPath, legacy, records, root} from './content.mjs'
import {detailHTML, publishDetails} from './details.mjs'
import {productionBuild, verifiedHome, verification} from '../cloudflare/analytics.mjs'

const temp = await mkdtemp(join(tmpdir(),'btr-details-'))
const read = path => readFile(join(temp,path),'utf8')
async function shell() {
  for (const file of ['index.html','ruin.html']) await copyFile(join(root,file),join(temp,file))
}
try {
  await shell()
  const template = await read('ruin.html')
  const entries = [...legacy, ...records().map(r=>r.entry)]
  await publishDetails(entries,temp)
  const home = await read('index.html')
  const origin = 'https://beyond-the-ruins.pages.dev/'
  const release = {CF_PAGES:'1', CF_PAGES_BRANCH:'main', CF_PAGES_URL:origin}
  assert(productionBuild(release))
  assert(productionBuild({...release,CF_PAGES_URL:'https://1234abcd.beyond-the-ruins.pages.dev'}))
  assert(!productionBuild({}))
  assert(!productionBuild({...release,CF_PAGES_BRANCH:'preview'}))
  for (const url of ['https://another.pages.dev',origin+'path',origin.replace('dev/','dev.example.org/')]) {
    assert(!productionBuild({...release,CF_PAGES_URL:url}))
  }
  assert(!home.includes('google-site-verification'))
  const verified = verifiedHome(home)
  assert(verified.split('</head>')[0].includes(verification))
  assert.throws(()=>verifiedHome(verified))
  const sitemap = await read('sitemap.xml')
  const locations = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1])
  assert.deepEqual(locations.sort(), [origin, ...entries.map(entry => origin + detailPath(entry))].sort())
  assert.equal(await read('robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + origin + 'sitemap.xml\n')
  const titles = new Set()
  assert(home.includes('id="hero-tour"'))
  for (const entry of entries) {
    const path = detailPath(entry)
    const page = await read(path+'index.html')
    const canonical = origin + path
    const array = page.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)
    const data = JSON.parse(array[1])
    assert.equal(data.url,canonical)
    assert.equal(data.description,entry.summary)
    assert.equal(data.mainEntity.name,entry.name)
    assert(home.includes('<li><a href="'+path+'">'))
    assert(page.includes('rel="canonical" href="'+canonical+'"'))
    assert(page.includes('property="og:url" content="'+canonical+'"'))
    assert(page.includes('id="ruin-detail">') || !entry.image)
    assert(!page.includes('Enable JavaScript'))
    assert.equal(page.match(/<h1\b/g).length,1)
    if (entry.guide || entry.status==='ready') assert.match(page,/<span>(Read the guide|Illustrated guide)<\/span>/)
    assert(page.includes('href="../../#explore"'))
    assert(page.includes('src="../../assets/site.js?'))
    if (entry.destination) assert(page.includes('id="ruin-viewer" href="../../'+entry.destination+'"'))
    if (entry.guide) assert(page.includes('id="ruin-guide" href="../../'+entry.guide+'"'))
    if (entry.image) {
      assert(page.includes('id="ruin-credit"><a href='))
      if (data.primaryImageOfPage) {
        assert.equal(data.primaryImageOfPage.isBasedOn,entry.image.source)
        assert.equal(data.primaryImageOfPage.license,entry.image.license.url)
        assert(page.includes('property="og:image" content="'+data.primaryImageOfPage.contentUrl+'"'))
      }
    }
    titles.add(page.match(/<title>(.*?)<\/title>/)[1])
  }
  assert.equal(titles.size,entries.length)
  // Text, including replacement-string metacharacters, must remain inert in
  // HTML body, attributes and JSON-LD. A preview may have no photos or guide.
  const text = 'A & B </script><script>alert("test")</script> $&'
  const sample = {
    ...entries.at(-1),id:'test-house',name:text,summary:text,community:true,type:'House',
    image:null,guide:null,preview:null,destination:null,status:'researching',location:null,
    confidence:[{feature:text,level:'speculative',basis:text,sources:[]}]
  }
  await shell()
  await publishDetails([sample],temp)
  assert(!(await read('index.html')).includes('id="hero-tour"'))
  const page = await read('sites/test-house/index.html')
  assert(!page.includes('<script>alert'))
  assert(page.includes('A &amp; B &lt;/script&gt;&lt;script&gt;alert(&quot;test&quot;)&lt;/script&gt; $&amp;'))
  assert.equal(JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)</)[1]).description,text)
  assert(page.includes('Location withheld or unknown'))
  assert(!page.includes('property="og:image"'))
  assert(page.includes('id="ruin-viewer" hidden'))
  assert(page.includes('id="ruin-guide" hidden'))
  assert(page.includes('id="ruin-preview" hidden'))
  assert.throws(()=>detailPath({...sample,id:'../x'}))
  assert.throws(()=>detailHTML(template.replace('id="ruin-name"',''),sample))
  console.log('Static site details, catalogue links, sitemap, isolated preview and escaping passed for',entries.length,'sites')
} finally {
  await rm(temp,{recursive:true,force:true})
}
