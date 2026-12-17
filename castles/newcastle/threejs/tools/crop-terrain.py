"""Extract the one-metre DTM crop used by the Newcastle blockout."""

import argparse
import json
from pathlib import Path

from tifffile import TiffFile

src = Path(__file__).resolve().parents[1] / "src"
layout = json.loads((src / "Layout.json").read_text())
origin = layout["origin"]
terrain = layout["terrain"]

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("dtm", type=Path, help="SS9080 DTM GeoTIFF, captured 2022-01-13")
args = parser.parse_args()

with TiffFile(args.dtm) as tile:
    meta = tile.geotiff_metadata
    if (not meta or meta["ProjectedCSTypeGeoKey"] != 27700
            or meta["GTRasterTypeGeoKey"] != 1 or meta["ModelPixelScale"][:2] != [1, 1]
            or meta["ModelTiepoint"] != [0, 0, 0, 290000, 181000, 0]):
        raise ValueError("Expected the SS9080 one-metre British National Grid GeoTIFF.")
    west, north = meta["ModelTiepoint"][3:5]
    column = round(origin["easting"] + terrain["west"] - (west + 0.5))
    row = round(north - 0.5 - (origin["northing"] + terrain["north"]))
    values = tile.pages[0].asarray()
    crop = values[row:row + terrain["rows"], column:column + terrain["columns"]]
    if crop.shape != (terrain["rows"], terrain["columns"]) or not (abs(crop) < 300).all():
        raise ValueError("Crop exceeds tile bounds or contains missing elevations.")

centimetres = ((crop - origin["elevation"]) * 100).round().astype("<i2")
(src / "land.bin").write_bytes(centimetres.tobytes())
