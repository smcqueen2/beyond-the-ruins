"""One local job. Checkpoint every frame, then encode and verify both deliverables."""
from pathlib import Path
import sys,os,time,shutil,msvcrt,subprocess as sp,traceback,json,ctypes,hashlib
from datetime import datetime
root=Path(__file__).resolve().parent
os.chdir(root)
flag=Path('pause.flag')
# These commands also work while an existing render controller holds the job lock.
if sys.argv[1:]==['--pause']:
 flag.touch(exist_ok=True)
 print('Pause requested. Check finish.py --status for Paused before shutting down.')
 sys.exit(0)
if sys.argv[1:]==['--status']:
 file=Path('status.js')
 if file.exists():
  state=json.loads(file.read_text(encoding='utf8').split('(',1)[1].rsplit(')',1)[0])
  print(state['state'],'|',state['done'],'of 960 frames saved |',state['detail'])
  if flag.exists() and state['state']!='Paused':print('Manual pause requested.')
 else:print('No progress file yet.')
 sys.exit(0)
if sys.argv[1:] not in ([],['--resume']):
 print('Use finish.py --pause, --resume or --status')
 sys.exit(0 if sys.argv[1:]==['--help'] else 2)
log=open('job.log','a',encoding='utf8',buffering=1)
sys.stderr=sys.stdout=log
from PIL import Image
from deliver import encode,ffmpeg,check
lock=open('running.lock','a+b')
resuming='--resume' in sys.argv
if resuming:flag.unlink(missing_ok=True)
for retry in range(11):
 lock.seek(0)
 try:
  msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
  break
 except OSError:
  if not resuming or retry==10:sys.exit(0)
  time.sleep(.25)
blender=Path(os.environ.get('BLENDER') or shutil.which('blender') or r'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe')
stage=Path('frames')
stage.mkdir(exist_ok=True)
frames={i:stage/('f%04d.png'%i) for i in range(1,961)}
done=set()
times=[]
latest=None
def valid(p):
 try:
  with p.open('rb') as f:
   head=f.read(26)
   if len(head)<26 or head[24]!=16 or head[25]!=2:return False
  with Image.open(p) as im:
   if im.size!=(1920,960) or im.format!='PNG':return False
   im.verify()
  return True
 except Exception:return False
def scan():
 global latest
 found=[]
 for p in stage.glob('f????.png'):
  i=int(p.stem[1:])
  if i in frames and i not in done:
   if valid(p):
    done.add(i);found.append((p.stat().st_mtime,i))
   else:p.rename(p.with_suffix('.invalid-'+str(time.time_ns())))
 if found:latest=max(found)[1]
 return len(found)
def battery():
 d=ctypes.create_string_buffer(12)
 return ctypes.windll.kernel32.GetSystemPowerStatus(d) and d.raw[0]==0
def status(state,detail='',nextframe=0):
 pace=sum(times[-32:])/len(times[-32:]) if times else 42.3
 data={'when':int(time.time()),'state':state,'detail':detail,'done':len(done),'last':latest,
       'next':nextframe,'pace':round(pace,1),'free':round(shutil.disk_usage(root).free/1e9,1),
       'mp4':Path('Into-the-Ward-1920.mp4.json').exists(),'mov':Path('Into-the-Ward-1920.mov.json').exists(),
       'preview':Path('Gate-study.mp4.json').exists()}
 tmp=Path('status.tmp')
 tmp.write_text('window.showStatus('+json.dumps(data)+');',encoding='utf8')
 for n in range(8):
  try:tmp.replace('status.js');break
  except PermissionError:time.sleep(.1)
def hold():
 while True:
  if flag.exists():
   status('Paused','Start finish.py --resume to continue.')
   return True
  if shutil.disk_usage(root).free<5650000000:
   status('Low disk space','Make space on C and use finish.py --resume. Completed frames are safe.')
   return True
  if not battery():return False
  status('On battery','Rendering resumes on mains power.')
  time.sleep(15)
def main():
 print(datetime.now(),'Starting',os.getpid())
 assert blender.is_file() and Path('Ogmore-Master.blend').exists() and ffmpeg()
 scan()
 print('Found',len(done),'verified PNGs')
 device=os.environ.get('CYCLES_DEVICE','CPU');failures=0
 # The first two seconds at the gate double as a native 24 fps playback check.
 demo=list(range(592,640))
 order=demo+[i for i in frames if i not in demo]
 while len(done)<960:
  if hold():return
  if all(i in done for i in demo) and not Path('Gate-study.mp4.json').exists():
   status('Encoding the gate preview')
   encode('Gate-study','frames/f%04d.png',592,48)
  pending=[i for i in order if i not in done]
  batch=pending[:min(48,len([i for i in demo if i not in done]) or 48)]
  start=time.monotonic()
  print(datetime.now(),device,'Batch',batch[0],batch[-1])
  status('Rendering',device,batch[0])
  with open('blender.log','ab') as blenderlog:
   worker=sp.Popen([str(blender),'-b','Ogmore-Master.blend','-t','7','--python-exit-code','1','-P','render_master.py','--',device,*map(str,batch)],
    stdout=blenderlog,stderr=sp.STDOUT,stdin=sp.DEVNULL,creationflags=sp.CREATE_NO_WINDOW|sp.BELOW_NORMAL_PRIORITY_CLASS)
   prev=start
   while True:
    result=worker.poll()
    count=scan()
    if count:
     now=time.monotonic()
     times.append((now-prev)/count);prev=now
     print(datetime.now(),'Finished',latest,'total',len(done),'elapsed',round(times[-1],1))
    if result is not None:break
    status('Pausing after this frame' if flag.exists() or battery() else 'Rendering',device,next((i for i in batch if i not in done),0))
    time.sleep(3)
  if hold():return
  if result!=0 or any(i not in done for i in batch):
   failures+=1
   print('Blender exit',result,'retry',failures)
   if failures>=4:raise RuntimeError('Blender stopped repeatedly. See blender.log and run finish.py --resume.')
   if failures>=2:device='CPU'
   time.sleep(6)
  else:failures=0
 if hold():return
 status('Checking the image sequence')
 assert len({hashlib.sha256(p.read_bytes()).digest() for p in frames.values()})==960
 for pro,label in ((False,'MP4'),(True,'ProRes')):
  if hold():return
  status('Encoding and verifying '+label)
  name='Into-the-Ward-1920'
  movie=Path(name+('.mov' if pro else '.mp4'))
  receipt=Path(str(movie)+'.json')
  if receipt.is_file() and movie.is_file():
   old=json.loads(receipt.read_text(encoding='utf8'))
   if check(movie,960,old['pixels'])==old:continue
  encode(name,'frames/f%04d.png',1,960,pro)
 status('Complete','Both films verified at 24 fps.')
 print(datetime.now(),'Complete')
try:main()
except Exception as exc:
 traceback.print_exc()
 status('Stopped',str(exc)[:160]+' See job.log.')
 raise
