import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
const root=fileURLToPath(new URL('../../',import.meta.url))
const og=join(root,'castles/ogmore/threejs')
const {build}=createRequire(join(og,'package.json'))('esbuild')

export function bundleViewer(media,compact,local,plugins=[]){
  const source=join(og,'src')
  const input=join(root,'scripts/wards')
  return build({
    entryPoints:[join(input,'viewer.js')],bundle:true,write:false,minify:true,legalComments:'inline',
    alias:{'@og':source},nodePaths:[join(og,'node_modules')],loader:{'.html':'text'},
    define:{WARD_MEDIA:JSON.stringify(media),WARD_COMPACT:JSON.stringify(compact),WARD_LOCAL:String(local)},plugins:[...plugins,{
      // Expose the measured construction routines to these views without
      // changing files whose digests authenticate the original light bake.
      name:'castle-library',setup(api){
        api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(input,'level.js')}))
        api.onLoad({filter:/[\\/]habitat\.js$/},async ({path})=>{
          if(path===join(source,'habitat.js'))return {contents:await readFile(path,'utf8')+'\nexport {Batch,brush,thinLeaves}'}
        })
        api.onLoad({filter:/[\\/]architecture\.js$/},async ({path})=>({
          contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'
        }))
      }
    }]
  })
}
