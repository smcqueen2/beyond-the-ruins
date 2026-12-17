"""Pack grid-centred samples from the SS9281 Welsh Government 1 m DTM."""
import argparse
import json
from pathlib import Path

import numpy as np
import rasterio


def axis(start, close_start, close_end, end):
    """Use the original metre cells near the castle and wider spacing farther out."""
    return np.array(sorted(set(
        list(range(start, end + 1, 8)) + list(range(close_start, close_end + 1))
        + [end]
    ))) + 0.5


def main():
    folder = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dtm", type=Path, help="SS9281 DTM GeoTIFF")
    args = parser.parse_args()
    origin_e, origin_n, origin_h = json.loads((folder / "src/Layout.json").read_text())["origin"]
    east = axis(-295, -75, 95, 680)
    north = axis(-480, -58, 52, 478)
    with rasterio.open(args.dtm) as source:
        if source.crs.to_epsg() != 27700 or source.res != (1.0, 1.0) or (
            source.bounds.left, source.bounds.bottom, source.bounds.right, source.bounds.top
        ) != (292000, 181000, 293000, 182000):
            raise ValueError("Expected the 1 m British National Grid tile SS9281")
        cols = (east + origin_e - source.bounds.left - 0.5).astype(int)
        rows = (source.bounds.top - north - origin_n - 0.5).astype(int)
        ground = source.read(1, masked=True)[np.ix_(rows, cols)]
        if ground.mask.any() or not np.isfinite(ground.data).all():
            raise ValueError("Missing elevation samples in the selected grid")
        centimetres = np.rint((ground.data - origin_h) * 100)
        if centimetres.min() < -32768 or centimetres.max() > 32767:
            raise ValueError("An elevation does not fit the signed centimetre encoding")
    header = np.array([len(east), len(north)], dtype="<i2")
    half_metres = np.concatenate([east, north]) * 2
    output = folder / "assets/ground.bin"
    output.write_bytes(header.tobytes() + half_metres.astype("<i2").tobytes()
                       + centimetres.astype("<i2").tobytes())
    print(f"{output.name} contains {len(east)} × {len(north)} samples")


if __name__ == "__main__":
    main()
