"""Bake Newcastle's receiver charts with Cycles. Based on Ogmore's split light passes."""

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


def world(point):
    x, y, z = point
    return x, -z, y


def png(pixels):
    height, width, _ = pixels.shape

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    rows = b"".join(b"\0" + row.tobytes() for row in pixels[::-1])
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">2I5B", width, height, 8, 2, 0, 0, 0)) + (
        chunk(b"IDAT", zlib.compress(rows, 8)) + chunk(b"IEND", b"")
    )


def pack(surfaces, density, width, pad):
    wanted = []
    for surface in surfaces:
        w, h = [max(12, math.ceil((hi - lo) * density * surface["density"]) + 1) for lo, hi in surface["extent"]]
        wanted.append((h, w, surface))
    x = y = row_height = 0
    charts = {}
    for h, w, surface in sorted(wanted, key=lambda item: (-item[0], item[2]["id"])):
        if w + pad * 2 > width:
            raise ValueError("Receiver wider than the atlas")
        if x + w + pad * 2 > width:
            x, y, row_height = 0, y + row_height, 0
        charts[surface["id"]] = [x + pad, y + pad, w, h]
        x += w + pad * 2
        row_height = max(row_height, h + pad * 2)
    return charts, math.ceil((y + row_height) / 16) * 16


def make_mesh(scene, name, positions, polygons, materials, assignments=None, uvs=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(positions, [], polygons)
    mesh.update()
    for material in materials:
        mesh.materials.append(material)
    if assignments is not None:
        mesh.polygons.foreach_set("material_index", np.asarray(assignments, dtype="i"))
    if uvs is not None:
        chart = mesh.uv_layers.new(name="Gate irradiance")
        chart.data.foreach_set("uv", np.asarray(uvs, dtype="f").ravel())
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj


def bake(source, output, density, samples, bounces, preset):
    started = time.monotonic()
    exported = source.read_bytes()
    data = json.loads(exported)
    width, pad, dilation = 1024, 6, 4
    charts, height = pack(data["surfaces"], density, width, pad)
    print(f"Gate light atlas: {width} × {height}, {len(charts)} padded charts", flush=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.max_bounces = scene.cycles.diffuse_bounces = bounces
    scene.cycles.use_adaptive_sampling = scene.cycles.use_denoising = False
    scene.cycles.seed = 129
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 8

    image = bpy.data.images.new("South passage irradiance", width, height, alpha=True, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    materials = []
    by_colour = {}

    def material(colour):
        key = tuple(colour)
        if key in by_colour:
            return by_colour[key]
        mat = bpy.data.materials.new("Diffuse proxy " + str(len(materials)))
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        nodes.clear()
        diffuse = nodes.new("ShaderNodeBsdfDiffuse")
        diffuse.inputs["Color"].default_value = (*colour, 1)
        target = nodes.new("ShaderNodeOutputMaterial")
        mat.node_tree.links.new(diffuse.outputs[0], target.inputs["Surface"])
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = image
        nodes.active = tex
        by_colour[key] = len(materials)
        materials.append(mat)
        return by_colour[key]

    positions, polygons, colours = [], [], []
    grass = material([0.13, 0.22, 0.075])
    path = material([0.22, 0.165, 0.103])
    for mesh in data["context"]:
        offset = len(positions)
        points = [world(p) for p in zip(*[iter(mesh["vertices"])] * 3)]
        positions.extend(points)
        diffuse = material(mesh["albedo"]) if "albedo" in mesh else grass
        ground = mesh.get("ground")
        for face in zip(*[iter(mesh["faces"])] * 3):
            polygons.append(tuple(offset + vertex for vertex in face))
            stepped = ground and sum(ground[v] for v in face) > 395
            colours.append(path if stepped else diffuse)
    make_mesh(scene, "Newcastle walls and local ground", positions, polygons, materials, colours)
    print(f"Context: {len(polygons)} triangles", flush=True)

    positions, polygons, uvs = [], [], []
    for surface in data["surfaces"]:
        x, y, w, h = charts[surface["id"]]
        grid = surface["grid"]
        nx, ny = len(grid) - 1, len(grid[0]) - 1
        normal = Vector(world(surface["normal"]))
        for i in range(nx):
            for j in range(ny):
                corners = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                points = [world(grid[col][row]) for col, row in corners]
                uv = [((x + 0.5 + col * (w - 1) / nx) / width,
                       (y + 0.5 + row * (h - 1) / ny) / height) for col, row in corners]
                a, b, c = map(Vector, points[:3])
                if (b - a).cross(c - a).dot(normal) < 0:
                    points.reverse()
                    uv.reverse()
                polygons.append(tuple(range(len(positions), len(positions) + 4)))
                positions.extend(points)
                uvs.extend(uv)
    target = make_mesh(scene, "South gateway receivers", positions, polygons, [materials[grass]], uvs=uvs)
    # The sampling surfaces must not cast a second set of shadows into the real passage.
    target.visible_diffuse = target.visible_shadow = False
    bpy.context.view_layer.objects.active = target
    target.select_set(True)

    rig = data["daylight"][preset]
    sky = scene.world = bpy.data.worlds.new("Newcastle skylight")
    sky.use_nodes = True
    background = sky.node_tree.nodes.get("Background")
    background.inputs[0].default_value = (*rig["sky"], 1)
    sky_strength = 0.63 if preset == "sun" else 0.85
    background.inputs[1].default_value = sky_strength
    solar = bpy.data.lights.new("Newcastle sun", "SUN")
    light = bpy.data.objects.new("Newcastle sun", solar)
    scene.collection.objects.link(light)
    solar.angle = 0.009 if preset == "sun" else 0.25
    solar.energy = 0

    seconds = {}

    def trace(name, components):
        begin = time.monotonic()
        bpy.context.view_layer.update()
        result = bpy.ops.object.bake(type="DIFFUSE", pass_filter=components, margin=dilation,
                                     margin_type="EXTEND", use_clear=True)
        if "FINISHED" not in result:
            raise RuntimeError(f"{name} did not bake: {result}")
        buffer = np.empty(width * height * 4, dtype="f")
        image.pixels.foreach_get(buffer)
        seconds[name] = round(time.monotonic() - begin, 2)
        print(f"{name}: {seconds[name]} s", flush=True)
        return buffer.reshape(height, width, 4)[:, :, :3].copy()

    skylight = trace("sky", {"DIRECT", "INDIRECT"})
    background.inputs[1].default_value = 0
    light.rotation_euler = (-Vector(world(rig["sunDirection"]))).to_track_quat("-Z", "Y").to_euler()
    solar.color = rig["sun"]
    solar.energy = rig["sunPower"]
    bounce = trace("bounce", {"INDIRECT"})

    # Cycles' colourless diffuse pass is irradiance divided by pi.
    range_max = 3.5
    energy = (skylight + bounce) * math.pi
    atlas = png(np.rint(np.sqrt(np.clip(energy / range_max, 0, 1)) * 255).astype("uint8"))
    output.mkdir(parents=True, exist_ok=True)
    name = "raking-sun" if preset == "sun" else "overcast"
    (output / (name + ".png")).write_bytes(atlas)
    means = {}
    for chart_name, (x, y, w, h) in charts.items():
        area = np.s_[y:y+h, x:x+w]
        means[chart_name] = [round(float(lightpass[area].mean() * math.pi), 4) for lightpass in (skylight, bounce)]
    manifest = {
        "preset": preset, "sourceKey": data["sourceKey"], "exportSha256": sha(exported),
        "pngSha256": sha(atlas), "width": width, "height": height, "range": range_max,
        "density": density, "padding": pad, "dilation": dilation, "samples": samples, "bounces": bounces,
        "cyclesVersion": bpy.app.version_string, "seed": 129, "device": "CPU, 8 threads",
        "contextTriangles": len(colours), "atlasBytes": len(atlas), "skyStrength": sky_strength,
        "passSeconds": seconds, "seconds": round(time.monotonic() - started, 2),
        "charts": charts, "chartMeanSkyAndBounce": means,
    }
    (output / (name + ".json")).write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"Finished in {manifest['seconds']} s. Atlas {len(atlas)} bytes. Mean light: {means}", flush=True)


if __name__ == "__main__":
    source_file, directory, *settings = sys.argv[sys.argv.index("--") + 1:]
    density, samples, bounces = map(int, settings[:3]) if settings else (56, 64, 4)
    preset = settings[3] if len(settings) > 3 else "sun"
    bake(Path(source_file), Path(directory), density, samples, bounces, preset)
