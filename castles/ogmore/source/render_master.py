"""Blender worker. Run via finish.py for resumable, verified output."""
import sys,os,time,bpy as b,ctypes,shutil
from pathlib import Path
root=Path(__file__).resolve().parent
os.chdir(root)
settings=(root/'quality.py').read_text(encoding='utf-8-sig')
exec(compile(settings,'quality.py','exec'))
args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='build':
 s.frame_set(1)
 assert s.camera.name.startswith('00')
 s['Master']='1920 x 960 | 24 fps | 32 sample adaptive Cycles | 16-bit RGB'
 b.context.preferences.filepaths.save_version=0
 b.ops.wm.save_as_mainfile(filepath=str(root/'Ogmore-Master.blend'),compress=True)
else:
 device(args[0])
 assert s.frame_start==1 and s.frame_end==960 and s.render.fps==24
 scratch=root/'staging';scratch.mkdir(exist_ok=True)
 out=root/'frames';out.mkdir(exist_ok=True)
 for code in args[1:]:
  status=ctypes.create_string_buffer(12)
  battery=ctypes.windll.kernel32.GetSystemPowerStatus(status) and status.raw[0]==0
  if battery or (root/'pause.flag').exists() or shutil.disk_usage(root).free<5650000000:
   print('Stopping at frame boundary',flush=True);break
  f=int(code)
  assert 1<=f<=960
  name='f%04d.png'%f
  if (out/name).exists(): continue
  draw(f,scratch)
  (scratch/name).replace(out/name)
