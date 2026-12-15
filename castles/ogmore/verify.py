"""Check the local media and source inputs against the published SHA-256 list."""
import argparse
import hashlib
from pathlib import Path
import re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--with-scene', action='store_true')
args = parser.parse_args()
here = Path(__file__).resolve().parent
verified = 0
for line in (here / 'SHA256SUMS').read_text(encoding='utf8').splitlines():
    digest, name = line.split('  ', 1)
    if name.startswith('../../releases/') and not args.with_scene:
        continue
    file = here / name
    with file.open('rb') as stream:
        got = hashlib.file_digest(stream, 'sha256').hexdigest()
    if got != digest:
        raise SystemExit('Checksum mismatch for ' + name)
    verified += 1
for file in [here / 'review/Review.html', here / 'README.md', here / 'evidence/README.md',
             here.parents[1] / 'README.md']:
    links = re.findall(r'(?:href="|src="|\]\()([^"\)]+)', file.read_text(encoding='utf8'))
    for href in links:
        if not href.startswith('https://') and not (file.parent / href).exists():
            raise SystemExit(f'Missing target {href} in {file.name}')
print(f'Checked {verified} files and all local links.')
