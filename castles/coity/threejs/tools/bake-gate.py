"""Bake the Coity gate sample with Blender Cycles using the exported Three.js triangles."""

import hashlib
import json
import math
from pathlib import Path
import struct
import sys
import time
import zlib

import bpy
from mathutils import Vector
import numpy as np


def sha(data):
    return hashlib.sha256(data).hexdigest()


def srgb_to_linear(hex_colour):
    channels = [((hex_colour >> shift) & 255) / 255 for shift in (16, 8, 0)]
    return [(c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4) for c in channels]


def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


def encode_png(pixels):
    height, width, _ = pixels.shape
    scanlines = b"".join(b"\0" + row.tobytes() for row in pixels[::-1])
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">2I5B", width, height, 8, 2, 0, 0, 0)) + (
        chunk(b"IDAT", zlib.compress(scanlines, 8)) + chunk(b"IEND", b"")
    )


def pack(surfaces, density, width, pad):
    charts = []
    mappings = {}
    for name, surface in surfaces.items():
        mappings[name] = {"count": surface["count"], "charts": []}
        for chart in surface["charts"]:
            w, h = [max(5, math.ceil(value * density) + 1) for value in chart["size"]]
            charts.append((h, w, name, chart, surface["albedo"]))
    x = y = row = 0
    receivers = []
    for h, w, name, chart, albedo in sorted(charts, key=lambda entry: (-entry[0], -entry[1], entry[2])):
        if w + 2 * pad > width:
            raise ValueError(f"Chart wider than atlas: {name}")
        if x + w + 2 * pad > width:
            x, y, row = 0, y + row, 0
        origin_x, origin_y = x + pad + .5, y + pad + .5
        uv = [[origin_x + i * (w - 1), origin_y + j * (h - 1)] for i, j in chart["uv"]]
        mappings[name]["charts"].append([chart["start"], uv])
        receivers.extend([(albedo, chart["positions"][:3], uv[:3]), (albedo, chart["positions"][3:], uv[3:])])
        x += w + 2 * pad
        row = max(row, h + 2 * pad)
    height = math.ceil((y + row) / 8) * 8
    return height, receivers, mappings


DIRECTIONS = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1)]


def add_site_regions(data, gate_height, atlas_width):
    field = data["field"]
    x0, x1, y0, y1 = field["bounds"]
    width, height = math.ceil((x1 - x0) * 3.3), math.ceil((y1 - y0) * 3.3)
    left, bottom = 5.5, gate_height + 5.5
    region = (left, bottom, width, height)
    terrain = []
    for albedo, points in field["triangles"]:
        uv = [(left + (x - x0) / (x1 - x0) * width, bottom + (y - y0) / (y1 - y0) * height) for x, y, _ in points]
        terrain.append((albedo, points, uv))

    grid = data["probes"]
    columns, rows = grid["columns"], grid["rows"]
    pts = grid["points"]
    valid = [[i for i in range(j * rows * columns, (j + 1) * rows * columns) if pts[i] is not None]
             for j in range(len(grid["heights"]))]
    left = math.ceil(region[0] + width) + 8
    pitch = 7
    room = (atlas_width - left - 4) // pitch
    cards, centres = [], {}
    for i, center in enumerate(pts):
        if center is None:
            continue
        for direction, vector in enumerate(DIRECTIONS):
            slot = len(centres)
            x, y = left + (slot % room) * pitch + 3, gate_height + (slot // room) * pitch + 3
            centres[(i, direction)] = (x, y)
            normal = Vector(vector)
            u = normal.orthogonal().normalized()
            v = normal.cross(u)
            p = Vector(center)
            square = [tuple(p + .07 * (u * a + v * b)) for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
            uv = [(x + a, y + b) for a, b in [(-1.4, -1.4), (1.4, -1.4), (1.4, 1.4), (-1.4, 1.4)]]
            cards.extend([(0, [square[j] for j in tri], [uv[j] for j in tri]) for tri in [(0, 1, 2), (0, 2, 3)]])

    lookup_y = math.ceil(max(gate_height + math.ceil(len(centres) / room) * pitch, region[1] + height) + 8)
    sample_rows = rows * len(DIRECTIONS) * len(grid["heights"])
    lookup = []
    for i, center in enumerate(pts):
        level, cell = divmod(i, columns * rows)
        col, row = cell % columns, cell // columns
        if center is None:
            def delta(c):
                other = c % (columns * rows)
                return (other % columns - col) ** 2 + (other // columns - row) ** 2
            sample = min(valid[level], key=delta)
        else:
            sample = i
        for j in range(len(DIRECTIONS)):
            lookup.append(((col, lookup_y + row + rows * (j + level * len(DIRECTIONS))), centres[(sample, j)]))
    total_height = math.ceil((lookup_y + sample_rows + 1) / 8) * 8
    site = {
        "field": {"bounds": field["bounds"], "rect": region},
        "probes": {k: v for k, v in grid.items() if k != "points"},
    }
    site["probes"].update({"originPixels": [.5, lookup_y + .5], "sampled": len(centres)})
    return total_height, terrain, cards, lookup, site


def mesh(name, polygons, scene, materials, size=None):
    coords = []
    faces = []
    albedos = []
    uvs = []
    for albedo, points, *chart in polygons:
        index = len(coords)
        # Consistent offsets preserve metric distances while avoiding large BVH coordinates.
        coords.extend((x - 60.9, y - 2, z) for x, y, z in points)
        faces.append((index, index + 1, index + 2))
        albedos.append(albedo)
        if size:
            uvs.extend((x / size[0], y / size[1]) for x, y in chart[0])
    geometry = bpy.data.meshes.new(name)
    geometry.from_pydata(coords, [], faces)
    geometry.update()
    for material in materials:
        geometry.materials.append(material)
    geometry.polygons.foreach_set("material_index", np.asarray(albedos, dtype="i"))
    if size:
        uv = geometry.uv_layers.new(name="Gate lightmap")
        uv.data.foreach_set("uv", np.asarray(uvs, dtype="f").ravel())
    obj = bpy.data.objects.new(name, geometry)
    scene.collection.objects.link(obj)
    if size:
        obj.select_set(True)
    return obj


def bake(source, output, density, samples, bounces):
    started = time.monotonic()
    source_bytes = source.read_bytes()
    data = json.loads(source_bytes)
    width = 768
    margin = 3
    padding = 4
    height, receivers, mappings = pack(data["surfaces"], density, width, padding)
    terrain, cards, lookup, site = [], [], [], None
    if data.get("field"):
        height, terrain, cards, lookup, site = add_site_regions(data, height, width)
    for info in mappings.values():
        info["charts"] = [[start, [round(coord, 7) for u, v in uv for coord in (u / width, v / height)]]
                          for start, uv in sorted(info["charts"])]
    if height > 4096:
        raise ValueError("Bake atlas exceeds the pilot texture size")
    print(f"Atlas {width} × {height}; {len(receivers)} receiving triangles; {len(data['context'])} occluders", flush=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.max_bounces = bounces
    scene.cycles.diffuse_bounces = bounces
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.use_denoising = False
    scene.cycles.seed = 129
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 8
    image = bpy.data.images.new("Gate indirect irradiance", width, height, alpha=True, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"

    materials = []
    for index, colour in enumerate(data["colours"]):
        mat = bpy.data.materials.new(f"Diffuse proxy {index}")
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        nodes.clear()
        diffuse = nodes.new("ShaderNodeBsdfDiffuse")
        diffuse.inputs["Color"].default_value = (*colour, 1)
        out = nodes.new("ShaderNodeOutputMaterial")
        mat.node_tree.links.new(diffuse.outputs[0], out.inputs["Surface"])
        texture = nodes.new("ShaderNodeTexImage")
        texture.image = image
        nodes.active = texture
        materials.append(mat)

    mesh("Terrain, curtain, structure and bridge context", data["context"], scene, materials)
    target = mesh("Gate receivers", receivers, scene, materials, (width, height))
    if terrain:
        mesh("Continuous ward and ditch receiver", terrain, scene, materials, (width, height))
        cards_obj = mesh("Exterior architecture probes", cards, scene, materials, (width, height))
        cards_obj.visible_shadow = False
        cards_obj.visible_diffuse = False
    bpy.context.view_layer.objects.active = target
    world = scene.world = bpy.data.worlds.new("Daylight sky")
    world.use_nodes = True
    sky = world.node_tree.nodes.get("Background")
    sky.inputs[0].default_value = (*srgb_to_linear(data["daylight"]["hemisphereSky"]), 1)
    sky.inputs[1].default_value = .58
    solar = bpy.data.lights.new("Daylight sun", "SUN")
    sun = bpy.data.objects.new("Daylight sun", solar)
    scene.collection.objects.link(sun)
    solar.angle = .009
    solar.energy = 0

    times = {}

    def trace(passes, name):
        before = time.monotonic()
        bpy.context.view_layer.update()
        status = bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, margin=margin, margin_type="EXTEND", use_clear=True)
        if "FINISHED" not in status:
            raise RuntimeError(f"Cycles {name} bake failed: {status}")
        buffer = np.empty(width * height * 4, dtype="f")
        image.pixels.foreach_get(buffer)
        times[name] = round(time.monotonic() - before, 2)
        print(f"{name}: {times[name]} s", flush=True)
        return buffer.reshape(height, width, 4)[:, :, :3].copy()

    # Sky arriving at the receiver and sky interreflection. Direct sunlight
    # is intentionally excluded from the second pass and stays live in Three.js.
    skylight = trace({"DIRECT", "INDIRECT"}, "sky")
    sky.inputs[1].default_value = 0
    east, up, south = [a - b for a, b in zip(data["daylight"]["position"], data["daylight"]["target"])]
    sun.rotation_euler = (-Vector((east, -south, up))).to_track_quat("-Z", "Y").to_euler()
    solar.color = srgb_to_linear(data["daylight"]["colour"])
    solar.energy = data["daylight"]["sun"]
    reflected = trace({"INDIRECT"}, "sunBounce")

    energy = (skylight + reflected) * math.pi
    for (x, y), (probe_x, probe_y) in lookup:
        energy[y, x] = energy[probe_y, probe_x]
    limit = 3.0
    quantized = np.rint(np.sqrt(np.clip(energy / limit, 0, 1)) * 255).astype("uint8")
    png = encode_png(quantized)
    output.mkdir(parents=True, exist_ok=True)
    (output / "daylight.png").write_bytes(png)
    manifest = {
        "key": data["key"],
        "exportSha256": sha(source_bytes),
        "sceneSha256": sha(b"{" + source_bytes.partition(b",")[2]),
        "scriptSha256": sha(Path(__file__).read_bytes()),
        "pngSha256": sha(png),
        "preset": "daylight", "width": width, "height": height, "limit": limit,
        "chartPadding": padding, "dilation": margin, "density": density,
        "samples": samples, "bounces": bounces, "cyclesVersion": bpy.app.version_string,
        "device": "CPU, 8 threads", "seed": 129, "contextBounds": data["bounds"],
        "receiverTriangles": len(receivers), "contextTriangles": len(data["context"]),
        "seconds": round(time.monotonic() - started, 2), "passSeconds": times,
        "skyStrength": .58, "skyPeak": round(float(skylight.max()), 4),
        "bouncePeak": round(float(reflected.max()), 4), "atlasBytes": len(png),
        "mappings": mappings,
        "site": site, "groundReceiverTriangles": len(terrain),
    }
    (output / "daylight.json").write_text(json.dumps(manifest, separators=(",", ":")) + "\n")
    print(f"Cycles bake complete: {manifest['atlasBytes']} bytes, {manifest['seconds']} s", flush=True)


if __name__ == "__main__":
    source_file, directory, *options = sys.argv[sys.argv.index("--") + 1:]
    settings = [int(value) for value in options] if options else [18, 64, 4]
    bake(Path(source_file), Path(directory), *settings)
