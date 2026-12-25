#!/usr/bin/env node
/**
 * Standard Pi-Travel-style Handbook Renderer (travel-planner-cn v2.0)
 *
 * Usage:
 *   node render_handbook.mjs \
 *     --data /abs/path/to/trip.json \
 *     --out /abs/path/to/project-dir \
 *     [--panel /abs/path/to/artifact-panel.html] \
 *     [--photos /abs/path/to/source-photos-dir]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, "..");
const AMAP_TPL = path.join(SKILL_ROOT, "templates", "amap-handbook.template.html");
const PANEL_TPL = path.join(SKILL_ROOT, "templates", "panel-handbook.template.html");
const VENDOR_DIR = path.join(SKILL_ROOT, "assets", "vendor");

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith("--")) {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) out[k.slice(2)] = true;
      else { out[k.slice(2)] = next; i++; }
    }
  }
  return out;
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeJsonEmbed(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function validateTripData(data) {
  const errors = [];
  if (!data || typeof data !== "object") errors.push("Root JSON must be an object");
  if (!data.meta?.title) errors.push("meta.title is required");
  if (!data.pois || typeof data.pois !== "object" || Object.keys(data.pois).length === 0) {
    errors.push("pois map must be non-empty");
  }
  if (!Array.isArray(data.days) || data.days.length === 0) {
    errors.push("days array must be non-empty");
  }

  const rawText = JSON.stringify(data);
  if (/(amap_key|AMAP_KEY|meituan[_-]?token|[0-9a-f]{64})/i.test(rawText)) {
    errors.push("Potential secret/API key/64-hex token detected in trip.json — aborting for security!");
  }

  const sids = new Set();
  for (const [pid, p] of Object.entries(data.pois || {})) {
    if (typeof p.lng !== "number" || typeof p.lat !== "number") {
      errors.push(`POI "${pid}" missing numeric lng/lat`);
    } else if (p.lng < 70 || p.lng > 140 || p.lat < 15 || p.lat > 56) {
      errors.push(`POI "${pid}" coordinates (${p.lng}, ${p.lat}) outside China GCJ-02 bounds`);
    }
  }

  for (const d of data.days || []) {
    if (!d.id || !d.label || !Array.isArray(d.stops) || d.stops.length === 0) {
      errors.push(`Day "${d.id || "?"}" missing id, label, or stops`);
      continue;
    }
    for (const s of d.stops) {
      if (!s.sid) errors.push(`Stop in day "${d.id}" missing sid`);
      else if (sids.has(s.sid)) errors.push(`Duplicate stop sid "${s.sid}"`);
      else sids.add(s.sid);
      if (!data.pois?.[s.poi]) errors.push(`Stop "${s.sid}" references unknown poi "${s.poi}"`);
      if (s.extraPoi && !data.pois?.[s.extraPoi]) {
        errors.push(`Stop "${s.sid}" references unknown extraPoi "${s.extraPoi}"`);
      }
    }
  }
  if (errors.length) {
    console.error("trip.json validation FAILED:\n - " + errors.join("\n - "));
    process.exit(1);
  }
}

function copyDirFiles(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return 0;
  fs.mkdirSync(dstDir, { recursive: true });
  let n = 0;
  for (const name of fs.readdirSync(srcDir)) {
    const sp = path.join(srcDir, name);
    if (!fs.statSync(sp).isFile()) continue;
    fs.copyFileSync(sp, path.join(dstDir, name));
    n++;
  }
  return n;
}

function renderTemplate(tplPath, data, photoPrefix) {
  const tpl = fs.readFileSync(tplPath, "utf8");
  const cloned = { ...data, photoPrefix };
  const title = data.meta?.pageTitle || `${data.meta?.title || "旅行攻略"} · 交互行程地图`;
  return tpl
    .replace("{{PAGE_TITLE}}", escapeHtml(title))
    .replace("{{TRIP_DATA_JSON}}", safeJsonEmbed(cloned));
}

const args = parseArgs(process.argv);
if (!args.data || (!args.out && !args.panel)) {
  console.error("Usage: node render_handbook.mjs --data trip.json --out <project-dir> [--panel <panel.html>] [--photos <dir>]");
  process.exit(1);
}

const tripData = JSON.parse(fs.readFileSync(args.data, "utf8"));
validateTripData(tripData);

const summary = { outputs: [] };

if (args.out) {
  const outDir = path.resolve(args.out);
  fs.mkdirSync(path.join(outDir, "assets", "vendor"), { recursive: true });
  fs.mkdirSync(path.join(outDir, "assets", "photos"), { recursive: true });
  copyDirFiles(VENDOR_DIR, path.join(outDir, "assets", "vendor"));
  if (args.photos) {
    summary.syncedLocalPhotos = copyDirFiles(path.resolve(args.photos), path.join(outDir, "assets", "photos"));
  }
  const html = renderTemplate(AMAP_TPL, tripData, args["photo-prefix"] ?? "assets/photos/");
  const outHtml = path.join(outDir, "index.html");
  fs.writeFileSync(outHtml, html, "utf8");
  summary.outputs.push(outHtml);
}

if (args.panel) {
  const panelPath = path.resolve(args.panel);
  const panelDir = path.dirname(panelPath);
  fs.mkdirSync(panelDir, { recursive: true });
  if (args.photos) {
    summary.syncedPanelPhotos = copyDirFiles(path.resolve(args.photos), path.join(panelDir, "photos"));
  }
  const html = renderTemplate(PANEL_TPL, tripData, args["panel-photo-prefix"] ?? "photos/");
  fs.writeFileSync(panelPath, html, "utf8");
  summary.outputs.push(panelPath);
}

console.log(JSON.stringify({ ok: true, ...summary }, null, 2));
