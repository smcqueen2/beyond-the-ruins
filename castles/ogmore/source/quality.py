"""Render the existing camera timeline in Cycles at 1920 x 960."""
from pathlib import Path
import bpy as b,sys,os,time,shutil
root=Path(__file__).resolve().parent
os.chdir(root)
s=b.context.scene;r=s.render;c=s.cycles
r.engine='CYCLES';r.resolution_x=1920;r.resolution_y=960;r.resolution_percentage=100
r.fps=24;r.fps_base=1
r.use_persistent_data=True;r.use_motion_blur=True;r.motion_blur_shutter=.28
c.samples=32;c.use_adaptive_sampling=True;c.adaptive_threshold=.035;c.adaptive_min_samples=8
c.max_bounces=5;c.diffuse_bounces=3;c.glossy_bounces=3;c.transmission_bounces=3
c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.denoising_prefilter='ACCURATE'
c.denoising_input_passes='RGB_ALBEDO_NORMAL';c.denoising_quality='HIGH';c.denoising_use_gpu=False
c.use_animated_seed=False;c.use_light_tree=False
r.image_settings.file_format='PNG';r.image_settings.color_mode='RGB';r.image_settings.color_depth='16';r.image_settings.compression=18
r.filepath='//frames/f'
def device(kind):
 c.device='CPU'
 if kind!='CPU':
  p=b.context.preferences.addons['cycles'].preferences
  p.compute_device_type=kind;p.refresh_devices()
  for d in p.devices:d.use=(d.type==kind)
  assert any(d.use and d.type==kind for d in p.devices)
  c.device='GPU'
def draw(f,folder):
 s.frame_set(f)
 assert s.camera.name.startswith('00' if f<=528 else '09')
 folder.mkdir(exist_ok=True)
 r.filepath=str(folder/('f%04d.png'%f))
 t=time.monotonic()
 print('Rendering',f,s.camera.name,c.device,flush=True)
 b.ops.render.render(write_still=True)
 print('Elapsed',f,round(time.monotonic()-t,2),flush=True)
