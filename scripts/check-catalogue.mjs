import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const data = readFileSync(new URL("../assets/ruins.js", import.meta.url), "utf8");
const { ruins } = runInNewContext(`${data}\n;catalogue`, {}, {
  filename: "assets/ruins.js",
  contextCodeGeneration: { strings: false, wasm: false },
  timeout: 1000,
});

if (!Array.isArray(ruins)) throw new Error("The catalogue must contain a ruins array.");

const levels = ["documented", "inferred", "speculative"];
const errors = [];
const ids = new Set();

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isSource(source) {
  if (!hasText(source?.label) || !hasText(source?.url) || !/^https?:\/\//i.test(source.url)) return false;
  try {
    return Boolean(new URL(source.url).hostname);
  } catch {
    return false;
  }
}

for (const [index, ruin] of ruins.entries()) {
  const name = ruin?.id || ruin?.name || `Ruin ${index + 1}`;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ruin?.id ?? "") || ids.has(ruin.id)) {
    errors.push(name + " needs a unique lowercase castle id.");
  }
  ids.add(ruin?.id);
  if (!hasText(ruin?.name) || !hasText(ruin?.summary)) errors.push(name + " needs a name and introduction.");
  if (!["ready", "in-progress", "researching", "planned"].includes(ruin?.status)) errors.push(name + " has an invalid stage.");
  const viewer = ruin?.status === "ready" ? ruin.destination : ruin?.preview;
  if (ruin?.status === "ready" || viewer) {
    const base = new URL("../", import.meta.url);
    const url = new URL(viewer, base);
    if (!url.href.startsWith(new URL("castles/" + ruin.id + "/threejs/", base).href) ||
        !url.pathname.endsWith(".html") || !existsSync(url) || !existsSync(new URL("THREE-LICENSE.txt", url))) {
      errors.push(name + " needs a working local viewer and licence.");
    }
  }
  if (!Array.isArray(ruin?.confidence) || ruin.confidence.length === 0) {
    errors.push(`${name} requires at least one historical confidence note.`);
    continue;
  }

  for (const [noteIndex, note] of ruin.confidence.entries()) {
    const nameAndNote = `${name}, confidence note ${noteIndex + 1}`;
    if (!hasText(note?.feature)) errors.push(`${nameAndNote} needs a feature name.`);
    if (!levels.includes(note?.level)) {
      errors.push(`${nameAndNote} needs a documented, inferred or speculative level.`);
    }
    if (!hasText(note?.basis)) errors.push(`${nameAndNote} needs an explanation of the evidence or uncertainty.`);
    if (!Array.isArray(note?.sources) || !Array.from(note.sources).every(isSource)) {
      errors.push(`${nameAndNote} needs a sources array with a label and HTTP(S) URL for each source.`);
    } else if ((note.level === "documented" || note.level === "inferred") && note.sources.length === 0) {
      errors.push(`${nameAndNote} is ${note.level} and needs at least one source link.`);
    }
  }
}

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Historical confidence checks passed for ${ruins.length} ruin entries.`);
}
