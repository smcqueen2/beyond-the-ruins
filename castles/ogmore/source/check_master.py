"""Inspect the saved master. This check never renders or writes a scene."""
import bpy

scene = bpy.context.scene
r = scene.render
assert (r.resolution_x, r.resolution_y, r.resolution_percentage) == (1920, 960, 100)
assert (r.fps, r.fps_base, scene.frame_start, scene.frame_end) == (24, 1, 1, 960)
assert r.image_settings.color_depth == '16'
assert r.engine == 'CYCLES' and scene.cycles.samples == 32 and r.use_motion_blur
assert len([o for o in scene.objects if o.type == 'CAMERA']) == 10
assert not bpy.data.libraries
images = [im for im in bpy.data.images if im.source == 'FILE']
assert len(images) == 13 and all(im.packed_file for im in images)
for frame, camera in [(1, '00'), (528, '00'), (529, '09'), (960, '09')]:
    scene.frame_set(frame)
    assert scene.camera.name.startswith(camera)
print('PASS 1920 x 960, 960 frames, packed images, correct camera change')
