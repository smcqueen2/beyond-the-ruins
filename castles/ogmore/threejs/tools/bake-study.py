"""Blender background experiment. Run tools/export.mjs first. Production atlas stays untouched."""
import sys
from pathlib import Path
# Reuse production geometry, diffuse materials, occluders and sky.
sys.argv=['blender','--','light-study','16','28','4']
src=Path('tools/cycles.py').read_text()
assert src.count('width=3072')==1
setup=src.split('light.energy=0')[0].replace('width=3072',"""
# Trace a deterministic subset of gate and stone charts. Every other
# receiver remains present as a diffuse bounce surface and shadow caster.
eligible={zone:[q for q in target if q[-1]==zone and min(q[0])>=4 and max(q[0])<=96] for zone in ('gate','facing')}
selected=set()
for zone,items in eligible.items():
 for i in np.linspace(0,len(items)-1,120,dtype=int):selected.add(items[i][1])
context.extend((q[2],q[3]) for q in target if q[1] not in selected and q[-1]!='probe')
target=[q for q in target if q[1] in selected or q[-1]=='probe']
width=512
""")
exec(compile(setup,'cycles-setup','exec'))
assert len(receivers)==240
light.energy=0
mask=np.zeros((height,width),dtype='uint8')
for _,x,y,w,h,zone in rects:
 if zone in eligible:mask[y:y+h,x:x+w]=1 if zone=='gate' else 2
values={}
timing={}
for count,seed in [(28,129),(96,129),(256,471)]:
 s.cycles.samples=count
 s.cycles.seed=seed
 before=time.perf_counter()
 key='indirect-'+str(count)
 bake('INDIRECT',key,width,height)
 values[count]=np.fromfile(path/(key+'.f32'),dtype=np.float32).reshape(height,width,3)
 timing[count]=round(time.perf_counter()-before,2)
report=dict(mode='sky indirect only, full occluders',bounces=bounces,seconds=timing,reference=256,surfaces=240,results={})
for zone,ix in [('gate',1),('facing',2)]:
 ref=values[256][mask==ix]
 result=dict(texels=len(ref),mean=float(np.mean(ref)),rmse={})
 for n in (28,96):
  result['rmse'][n]=float(np.sqrt(np.mean((values[n][mask==ix]-ref)**2)))
 report['results'][zone]=result
assert all(q['mean']>0 for q in report['results'].values())
Path('reports/light-study.json').write_text(json.dumps(report,indent=2))
print(report,flush=True)
