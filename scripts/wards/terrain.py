"""Refresh the 4 m context grids from the DataMapWales 1 m DTM mosaic.

Run from the checkout with Python 3, rasterio and numpy. The reader uses
HTTP range requests. Only the local windows are read. Each signed int16
is an absolute height in decimetres, -32768 for no data. North row first.
"""
from pathlib import Path
import json
import re
import sys
from hashlib import sha256

import rasterio
import numpy as np
from rasterio.windows import Window

URL = 'https://dmwproductionblob.blob.core.windows.net/cogs/lidar/wales_dtm_32bit_cog.tif'
ROOT = Path(__file__).resolve().parents[2]
RADIUS = 1024
STEP = 4
SIZE = RADIUS * 2 // STEP + 1
VOID = -32768
# Positive bearing is clockwise from grid north to local +Y on the plan.
BEARINGS = {'castell-y-bere': 32, 'flint': 20, 'candleston': -30}


def extract(dataset, castle):
    evidence = castle / 'evidence'
    text = (evidence / 'README.md').read_text(encoding='utf8')
    match = re.search(r'British National Grid E (\d+), N (\d+)', text)
    east, north = map(int, match.groups())
    if castle.name == 'kenfig':
        # Wessex 77509, fig. 1. The scene origin lies south of the keep.
        east, north = 280070, 182480
    row, col = dataset.index(east, north)
    window = Window(col - RADIUS - 2, row - RADIUS - 2, SIZE * STEP, SIZE * STEP)
    heights = dataset.read(1, window=window, out_shape=(SIZE, SIZE),
                           resampling=rasterio.enums.Resampling.bilinear, masked=True)
    mid = SIZE // 2
    courtyard = heights[mid-3:mid+4, mid-3:mid+4].compressed()
    assert len(courtyard) and np.isfinite(courtyard).all(), castle
    assert heights.min() > -327 and heights.max() < 3276.7, (castle, heights.min(), heights.max())
    raw = np.rint(heights * 10).filled(VOID).astype('<i2').tobytes()
    dest = evidence / 'terrain'
    dest.mkdir(exist_ok=True)
    metadata = dict(source=URL, crs='EPSG:27700', east=east, north=north,
                    bearing=BEARINGS.get(castle.name, 0), datum=float(round(float(np.median(courtyard)), 2)),
                    step=STEP, size=SIZE, noData=VOID, units='decimetres',
                    valid=int(heights.count()), sha256=sha256(raw).hexdigest())
    (dest / 'context.bin').write_bytes(raw)
    (dest / 'grid.json').write_text(json.dumps(metadata, indent=2) + '\n', encoding='utf8')
    print(castle.name, 'datum', metadata['datum'], 'range', heights.min(), heights.max(),
          'valid', metadata['valid'], flush=True)


if __name__ == '__main__':
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='40',
                      GDAL_HTTP_MAX_RETRY='2'), rasterio.open('/vsicurl/' + URL) as src:
        assert src.crs.to_epsg() == 27700 and src.res == (1, 1)
        failed = []
        for path in sorted((ROOT / 'castles').glob('*/scene.mjs')):
            if len(sys.argv) > 1 and path.parent.name not in sys.argv[1:]:
                continue
            try:
                extract(src, path.parent)
            except Exception as exc:
                print('Failed', path, exc, flush=True)
                failed.append(path.parent.name)
        if failed:
            raise SystemExit('Missing grids for ' + ', '.join(failed))
