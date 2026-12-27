// Offline consistency checks. Human review must establish permission and provenance.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root));
const { version, photos, groups } = JSON.parse(read("docs/rights.json"));
assert.equal(version, 1, "Unknown rights register version");
assert(Array.isArray(photos) && Array.isArray(groups), "Expected photos and groups");

function checkText(record, fields) {
  for (const field of fields) {
    assert(typeof record?.[field] === "string" && record[field].trim(),
      (record?.id || "Rights record") + " needs " + field);
  }
  const source = new URL(record.source);
  assert(source.protocol === "https:" && !source.username && !source.password,
    record.id + " needs a public HTTPS source");
}
function file(path) {
  assert(typeof path === "string" && /^[\w./-]+$/.test(path), "Invalid register path");
  const parts = path.split("/");
  let prefix = "";
  for (const part of parts) {
    assert(part && part !== "." && part !== "..", "Invalid register path " + path);
    prefix += (prefix ? "/" : "") + part;
    const stat = lstatSync(new URL(prefix, root), {throwIfNoEntry: false});
    assert(stat && !stat.isSymbolicLink(), "Missing or linked rights record " + prefix);
    if (path === prefix) assert(stat.isFile(), "Expected file " + path);
  }
}

// Follow the catalogue checker for legacy entries. Run CI without secrets or write access.
const { ruins } = runInNewContext(read("assets/ruins.js").toString() + "\n;catalogue", {}, {
  filename: "assets/ruins.js", contextCodeGeneration: { strings: false, wasm: false }, timeout: 1000,
});
const entries = new Map(ruins.filter(r => r.image?.path?.startsWith("assets/photos/"))
  .map(r => [r.id, r.image]));
const files = new Set(readdirSync(new URL("assets/photos/", root)).map(name => "assets/photos/" + name));
for (const photo of photos) {
  checkText(photo, ["id", "path", "title", "author", "source", "changes", "sha256"]);
  assert(["catalogue-record", "source-checked"].includes(photo.review), "Unknown review state " + photo.id);
  const image = entries.get(photo.id);
  assert(image && files.delete(photo.path), "Unmatched or duplicate photo " + photo.id);
  entries.delete(photo.id);
  for (const field of ["path", "title", "author", "source"]) {
    assert.equal(photo[field], image[field], photo.id + " differs from catalogue " + field);
  }
  const licence = /^CC (BY(?:-SA)?) ([234]\.0)$/.exec(photo.license?.label);
  assert(licence, photo.id + " needs review of the photo licence policy");
  assert.equal(photo.license.url,
    "https://creativecommons.org/licenses/" + licence[1].toLowerCase() + "/" + licence[2] + "/",
    photo.id + " licence link does not match label");
  for (const field of ["label", "url"]) {
    assert.equal(photo.license[field], image.license?.[field], photo.id + " differs from catalogue licence");
  }
  file(photo.path);
  assert.equal(createHash("sha256").update(read(photo.path)).digest("hex"), photo.sha256,
    "Review photo bytes, credit and transformation notes for " + photo.id);
}
assert.equal(entries.size, 0, "Unregistered photos for " + [...entries.keys()].join(", "));
assert.equal(files.size, 0, "Unregistered files in assets/photos " + [...files].join(", "));

const ids = new Set();
for (const group of groups) {
  checkText(group, ["id", "author", "scope", "terms", "source", "changes"]);
  assert(!ids.has(group.id), "Duplicate rights group " + group.id);
  ids.add(group.id);
  assert(["included", "reference", "service", "review"].includes(group.use), "Unknown use " + group.id);
  assert(Array.isArray(group.records) && group.records.length, "Missing evidence for " + group.id);
  group.records.forEach(file);
}
for (const id of ["three", "map-packages", "tiles", "relief", "locations", "lidar", "surfaces",
  "residents", "motion", "archive", "audio", "renders"]) {
  assert(ids.has(id), "Missing rights group " + id);
}
console.log("Rights register matches", photos.length, "catalogue photographs and",
  groups.length, "source groups. Permission and attribution require human review.");
