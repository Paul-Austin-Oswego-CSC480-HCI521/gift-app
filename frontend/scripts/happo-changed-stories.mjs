// Works out which Storybook story files a set of changed files can affect, so Happo only
// screenshots those and borrows every other screenshot from its baseline report.
//
//   node scripts/happo-changed-stories.mjs <base-ref> [<head-ref>]
//
// Prints one line to stdout:
//   FULL             screenshot everything (a global file changed, or the diff can't be trusted)
//   [ ...json ]      a Happo --only value, e.g. [{"storyFile":"src/components/gift-tile/gift-tile.stories.js"}]
//                    ([] means no story can have changed)
// The reasons go to stderr so they show in the CI log.
//
// A story file is affected when it, or anything it imports (followed through relative JS/CSS
// imports, CSS @import and url()), changed. Anything .storybook/preview.js imports is loaded by
// every story, so a change there is FULL, as is a change to the Storybook, Happo or dependency
// config. Changes nothing imports (docs, unit tests, e2e, page scripts) affect no story.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

const root = resolve(import.meta.dirname, "..");
const toPosix = (p) => p.split(sep).join("/");
const rel = (abs) => toPosix(relative(root, abs));

// Any change here re-screenshots everything.
const GLOBAL = [
  /^\.storybook\//,
  /^package(-lock)?\.json$/,
  /^happo\.config\.mjs$/,
  /^vite\.config\.js$/,
  /^public\//,
];

function changedFiles(base, head) {
  const out = execFileSync("git", ["diff", "--name-only", "--no-renames", `${base}...${head}`, "--", "."], {
    cwd: root,
    encoding: "utf8",
  });
  // git prints paths relative to the repo root; keep the ones under frontend/, relative to it.
  const prefix = toPosix(relative(execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: root, encoding: "utf8" }).trim(), root));
  return out
    .split("\n")
    .filter(Boolean)
    .filter((f) => f.startsWith(`${prefix}/`))
    .map((f) => f.slice(prefix.length + 1));
}

function walk(dir, keep, found = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".") && name !== ".storybook") continue;
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) walk(abs, keep, found);
    else if (keep(abs)) found.push(abs);
  }
  return found;
}

const SPECIFIERS = [
  /\bimport\s+(?:[^"'`;]*?\sfrom\s+)?["']([^"']+)["']/g, // import x from "./a.js", import "./a.css"
  /\bexport\s+[^"'`;]*?\sfrom\s+["']([^"']+)["']/g, // export { x } from "./a.js"
  /\bimport\(\s*["']([^"']+)["']\s*\)/g, // import("./a.js")
  /\bnew\s+URL\(\s*["']([^"']+)["']\s*,\s*import\.meta\.url/g, // new URL("./img.png", import.meta.url)
  /@import\s+(?:url\()?\s*["']?([^"')\s;]+)/g, // CSS @import
  /\burl\(\s*["']?([^"')\s]+)/g, // CSS url(...)
];

// The local files `file` pulls in. Bare specifiers (lit, @carbon/...) are dependencies, covered by
// package-lock.json being GLOBAL.
function importsOf(file) {
  const text = readFileSync(file, "utf8");
  const deps = new Set();
  for (const pattern of SPECIFIERS) {
    for (const [, spec] of text.matchAll(pattern)) {
      const clean = spec.split(/[?#]/)[0];
      let target;
      if (clean.startsWith(".")) target = resolve(dirname(file), clean);
      else if (clean.startsWith("/src/")) target = join(root, clean);
      else continue;
      if (existsSync(target) && statSync(target).isFile()) deps.add(target);
    }
  }
  return deps;
}

// Happo only captures the light theme, so a CSS file whose every top-level rule is scoped to the
// dark theme cannot change a screenshot. Checked from the file's contents (not a fixed list) so an
// unscoped rule added later makes it count again.
function isDarkOnlyCss(file) {
  const abs = join(root, file);
  if (!file.endsWith(".css") || !existsSync(abs)) return false;
  const css = readFileSync(abs, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === "{") {
      if (depth === 0) selectors.push(css.slice(start, i).trim());
      depth++;
    } else if (css[i] === "}") {
      depth--;
      if (depth === 0) start = i + 1;
    } else if (css[i] === ";" && depth === 0) {
      start = i + 1; // top-level @import/@charset
    }
  }
  return selectors.length > 0 && selectors.every((s) => s.split(",").every((part) => /brand-dark|cds--g100/.test(part)));
}

function closure(entry, graph) {
  const seen = new Set([entry]);
  const queue = [entry];
  while (queue.length) {
    const file = queue.pop();
    if (!/\.(m?js|css)$/.test(file)) continue;
    if (!graph.has(file)) graph.set(file, importsOf(file));
    for (const dep of graph.get(file)) {
      if (!seen.has(dep)) {
        seen.add(dep);
        queue.push(dep);
      }
    }
  }
  return new Set([...seen].map(rel));
}

const [base, head = "HEAD"] = process.argv.slice(2);
if (!base) {
  console.error("usage: happo-changed-stories.mjs <base-ref> [<head-ref>]");
  process.exit(2);
}

let changed;
try {
  changed = changedFiles(base, head).filter((f) => {
    if (!isDarkOnlyCss(f)) return true;
    console.error(`Ignoring ${f}: every rule is dark-theme only, and Happo captures light.`);
    return false;
  });
} catch (error) {
  console.error(`Could not diff ${base}...${head} (${error.message.trim()}); running everything.`);
  console.log("FULL");
  process.exit(0);
}

const graph = new Map();
const global = changed.filter((f) => GLOBAL.some((re) => re.test(f)));
const previewDeps = closure(join(root, ".storybook", "preview.js"), graph);
global.push(...changed.filter((f) => previewDeps.has(f)));
if (global.length) {
  console.error(`Global change, running everything:\n  ${[...new Set(global)].join("\n  ")}`);
  console.log("FULL");
  process.exit(0);
}

const storyFiles = walk(root, (abs) => abs.endsWith(".stories.js")).filter((abs) => /^(src|stories)\//.test(rel(abs)));
const affected = [];
for (const story of storyFiles) {
  const deps = closure(story, graph);
  const hits = changed.filter((f) => deps.has(f));
  if (hits.length) affected.push({ storyFile: rel(story), because: hits });
}

console.error(`${changed.length} changed file(s) under frontend/, ${affected.length} of ${storyFiles.length} story files affected.`);
for (const { storyFile, because } of affected) console.error(`  ${storyFile}  <- ${because.join(", ")}`);
console.log(JSON.stringify(affected.map(({ storyFile }) => ({ storyFile }))));
