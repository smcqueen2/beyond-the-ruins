# Ogmore · Into the Ward

The scene represents a working interpretation around 1280. The date gives the project a consistent point of reference. Many lost details cannot be dated that precisely. [Evidence and credits](evidence/README.md) records the decisions.

## Open the scene

Download **Ogmore-Master.blend** from the release tagged `ogmore-v0.1.0`. This file contains the cameras, geometry and 13 packed images. Check its SHA-256 against [SHA256SUMS](SHA256SUMS). Use Blender 5.3.1, select the timeline and press Space. F12 renders the selected frame with the water, lighting and smoke. The camera switch at frame 529 is intentional.

| Time | Frame | View |
| --- | ---: | --- |
| 00:00 | 1 | Ewenny stepping stones |
| 00:05 | 121 | Castle reveal |
| 00:16 | 385 | Western wall |
| 00:22 | 529 | Cut to the bridge |
| 00:26.5 | 637 | Centre of the vaulted passage |
| 00:29 | 697 | Lodging over the eastern undercroft |
| 00:33 | 793 | North hall and kitchen |
| 00:37 | 889 | Rise above the courtyard |
| 00:39.96 | 960 | View back to the keep |

The [review](review/Review.html) has chapter jumps, half-speed playback and frame stepping. The film is a 768 × 384 review copy at 24 fps. The 1920 × 960 gate study covers frames 592–639. The full high-resolution film is still in production at this snapshot. The packed Blender file is the actual source used for that render.

## Rebuild offline

Use a recent Python 3 and Blender 5.3.1. The build uses Blender's bundled NumPy and the checked-in terrain, layout, sky and texture files. It creates a new folder, checks every stage and finishes without rendering the movie. From this directory in PowerShell run

```powershell
python rebuild.py --blender 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
```

Open `_build/Ogmore-Master.blend`. For a second build, pass `--output _build/another-take` or choose a different new directory. The build refuses to overwrite an existing directory. Rebuilt Blender files can have different binary hashes. The checks compare the scene, geometry, cameras and dependencies.

| Source | Purpose |
| --- | --- |
| [geography.py](source/geography.py) | Build the cropped terrain and crossing reference from Landscape.npz and Layout.json. |
| [architecture.py](source/architecture.py) | Construct the castle, outer bailey, bridge and open passage. |
| [environment.py](source/environment.py) | Add the worn stones, vegetation and material maps. |
| [atmosphere.py](source/atmosphere.py) | Add warm light, wind, pennon, ripples, haze and chimney smoke. |
| [flight.py](source/flight.py) | Animate the river approach. |
| [tour.py](source/tour.py) and [ward.py](source/ward.py) | Add the gate pass, courtyard arc and removable details. |
| [quality.py](source/quality.py) and [render_master.py](source/render_master.py) | Configure the Cycles master and write completed frames atomically. |

The optional site comparison script `site_plan.py` uses Pillow, NumPy, the Windows Segoe UI fonts and survey.npz. Run it in the build folder.

## Render a new master on Windows

Run the controller in a **fresh build directory**. It reuses existing frame numbers, so keep separate builds for any scene or settings changes. Use Python 3.12 with Pillow, and FFmpeg with libx264 and prores_ks. Put the executables on PATH or set the BLENDER and FFMPEG environment variables to their full paths. Allow at least 18 GB of free disk space. Rendering is a separate, lengthy operation.

```powershell
Set-Location _build
# Optional for a compatible NVIDIA setup. The default is CPU.
$env:CYCLES_DEVICE = 'CUDA'
python finish.py --resume
```

Use `python finish.py --pause` in a second terminal in the same directory. Check `python finish.py --status` and wait for **Paused** before shutting down. Run `python finish.py --resume` to continue. The worker checks mains power and free space at frame boundaries. It renders the gate preview first. Output is 16-bit RGB PNG at 1920 × 960 with an adaptive 8–32 sample range, five light bounces, denoising and a 0.28-frame shutter. The encoder verifies the H.264 MP4 and ProRes 422 HQ MOV, then writes receipts alongside the films.

The checksum file covers the distributed media, input files and original release scene. Place the downloaded scene in the repository's local `releases` folder before running `python verify.py --with-scene` here. Use `python verify.py` for a checkout without the release asset.
