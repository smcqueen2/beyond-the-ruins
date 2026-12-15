"""Rebuild the Ogmore scene from the checked-in inputs without rendering a film."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, default=here / '_build',
                    help='A new directory, never an existing working scene')
parser.add_argument('--blender', default=os.environ.get('BLENDER') or shutil.which('blender')
                    or r'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe')
parser.add_argument('--threads', type=int, default=3)
options = parser.parse_args()
out = options.output.resolve()
if out.exists() or (here / 'source') in out.parents:
    parser.error('Choose a fresh output directory outside source.')
if not Path(options.blender).is_file():
    parser.error('Set --blender to the complete path to Blender 5.3.1.')
shutil.copytree(here / 'source', out)

def run(script, scene=None, *extra):
    print('Running', script, flush=True)
    cmd = [options.blender, '-b', '--factory-startup', '--disable-autoexec']
    if scene:
        cmd.append(scene)
    cmd.extend(['-t', str(options.threads), '--python-exit-code', '1', '-P', script])
    if extra:
        cmd.extend(['--', *extra])
    subprocess.run(cmd, cwd=out, check=True)

run('geography.py')
run('check_site.py', 'Ogmore-Focus.blend')
for builder, test in [('architecture', 'castle'), ('environment', 'environment'),
                      ('atmosphere', 'atmosphere'), ('flight', 'flight'), ('tour', 'tour')]:
    run(builder + '.py')
    run('check_' + test + '.py')
run('render_master.py', 'Into-the-Ward.blend', 'build')
run('check_master.py', 'Ogmore-Master.blend')
print('Ready', out / 'Ogmore-Master.blend')
