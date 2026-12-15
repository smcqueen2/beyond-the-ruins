"""Write and verify a playback copy and 10-bit editing master. No changes to the original."""
from pathlib import Path
import os,sys,shutil,subprocess as sp,hashlib,json,time
root=Path(__file__).resolve().parent
os.chdir(root)
def ffmpeg():
 return os.environ.get('FFMPEG') or shutil.which('ffmpeg')
def call(*args):
 return sp.check_output([str(ffmpeg()),'-nostdin','-hide_banner','-v','error','-xerror',*map(str,args)],creationflags=sp.CREATE_NO_WINDOW)
def check(path,count,pix):
 text=call('-i',path,'-map','0:v:0','-f','framemd5','-').decode()
 rows=[line.split(',') for line in text.splitlines() if line and not line.startswith('#')]
 assert '1920x960' in text and '1/24' in text and len(rows)==count,(path,text[:280])
 assert [int(r[2]) for r in rows]==list(range(count))
 assert len({r[-1] for r in rows})==count
 assert all(int(r[4])==(1920*960*3//2 if pix=='yuv420p' else 1920*960*4) for r in rows)
 with path.open('rb') as fh:sha=hashlib.file_digest(fh,'sha256').hexdigest()
 return dict(frames=count,fps=24,width=1920,height=960,pixels=pix,seconds=count/24,sha256=sha,bytes=path.stat().st_size)
def encode(base,pattern,start,count,pro=False):
 folder=Path(base).parent
 folder.mkdir(exist_ok=True)
 path=Path(base+('.mov' if pro else '.mp4'))
 tmp=path.with_name(path.stem+'.writing'+path.suffix)
 pix='yuv422p10le' if pro else 'yuv420p'
 opts=['-c:v','prores_ks','-profile:v','3','-vendor','apl0'] if pro else ['-c:v','libx264','-crf','13','-preset','slow','-g','24','-movflags','+faststart']
 call('-y','-framerate','24','-start_number',start,'-i',pattern,'-frames:v',count,
      '-vf','scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format='+pix,
      *opts,'-threads','6','-pix_fmt',pix,'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-an',tmp)
 info=check(tmp,count,pix)
 tmp.replace(path)
 path.with_suffix(path.suffix+'.json').write_text(json.dumps(info,indent=2),encoding='utf8')
 print('Verified',path,info,flush=True)
 return info
if __name__=='__main__':
 for pro in (False,True):encode('Into-the-Ward-1920','frames/f%04d.png',1,960,pro)
