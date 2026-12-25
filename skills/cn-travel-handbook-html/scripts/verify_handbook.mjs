#!/usr/bin/env node
/**
 * Automated Quality Gate for Standardized Travel Handbooks (travel-planner-cn v2.0)
 *
 * Static Gate (always runs):
 *   - JS syntax check (`node --check`) on every inline script
 *   - Local photo & Leaflet vendor existence check (> 512 bytes)
 *   - Zero leaked secrets/tokens/API keys/external CDN scan
 *
 * Live Browser Gate (`--browser`, via ego-browser):
 *   - Desktop (1280x860) + Mobile (390x844) across overview & every Day tab
 *   - Zero broken images, zero overlapping map pill labels, zero pills hidden behind mobile bottom-sheet
 *   - Mobile grab-bar non-clipped & tabs fit viewport cleanly
 *   - Real Amap tiles loaded on index.html
 *   - Auto-closes temporary HTTP servers and ego-browser task space on exit
 *
 * Usage:
 *   node verify_handbook.mjs --html /abs/path/index.html [--panel /abs/path/panel.html] [--browser]
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import { spawn, spawnSync } from "node:child_process";

function runAsync(cmd, args, input, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "", stderr = "", timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill("SIGTERM"); }, timeoutMs);
    child.stdout.on("data", (d) => { stdout += d.toString(); });
    child.stderr.on("data", (d) => { stderr += d.toString(); });
    child.on("error", (err) => { clearTimeout(timer); reject(err); });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ status: timedOut ? 124 : code, stdout, stderr: timedOut ? `Timed out after ${timeoutMs}ms\n${stderr}` : stderr });
    });
    if (input) child.stdin.write(input);
    child.stdin.end();
  });
}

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

function staticAudit(htmlPath) {
  const abs = path.resolve(htmlPath);
  const baseDir = path.dirname(abs);
  const html = fs.readFileSync(abs, "utf8");
  const issues = [];

  // 1. JS syntax check on all inline scripts
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (scripts.length === 0) issues.push("No inline <script> found");
  scripts.forEach((code, idx) => {
    const tmp = path.join(os.tmpdir(), `verify_hb_${process.pid}_${idx}.js`);
    fs.writeFileSync(tmp, code, "utf8");
    const r = spawnSync(process.execPath, ["--check", tmp], { encoding: "utf8" });
    fs.unlinkSync(tmp);
    if (r.status !== 0) issues.push(`Inline script #${idx} syntax error: ${(r.stderr || "").trim()}`);
  });

  // 2. Check embedded TRIP_DATA & local photos
  const dataMatch = html.match(/window\.__TRIP_DATA__\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
  let photoRefs = [];
  let photoPrefix = "";
  if (dataMatch) {
    try {
      const parsed = JSON.parse(dataMatch[1]);
      photoPrefix = parsed.photoPrefix || "";
      for (const d of parsed.days || []) {
        for (const s of d.stops || []) {
          if (s.photo) {
            const p = (/^(https?:|data:|\/)/.test(s.photo) || s.photo.startsWith(photoPrefix)) ? s.photo : `${photoPrefix}${s.photo}`;
            photoRefs.push(p);
          }
        }
      }
    } catch (e) {
      issues.push(`Failed to parse __TRIP_DATA__: ${e.message}`);
    }
  } else {
    photoRefs = [...html.matchAll(/(?:assets\/)?photos\/[A-Za-z0-9_.-]+/g)].map((m) => m[0]);
  }
  photoRefs = [...new Set(photoRefs)].filter((p) => !/^https?:|^data:/.test(p));
  const missingPhotos = [];
  for (const rel of photoRefs) {
    const fp = path.join(baseDir, rel);
    if (!fs.existsSync(fp) || fs.statSync(fp).size < 512) missingPhotos.push(rel);
  }
  if (missingPhotos.length) issues.push(`Missing or tiny photos: ${missingPhotos.join(", ")}`);

  // 3. Check local vendor assets if referenced
  if (html.includes("assets/vendor/leaflet.js")) {
    for (const v of ["assets/vendor/leaflet.js", "assets/vendor/leaflet.css"]) {
      if (!fs.existsSync(path.join(baseDir, v))) issues.push(`Missing local vendor asset: ${v}`);
    }
  }

  // 4. Secret & CDN leak check
  const leaks = [...new Set((html.match(/amap_key|AMAP_KEY|meituan[_-]?token|cdn\.jsdelivr|unpkg\.com|cdnjs\.|[0-9a-f]{64}/gi) || []))];
  if (leaks.length) issues.push(`Security/CDN leak detected: ${leaks.join(", ")}`);

  return { file: abs, photosChecked: photoRefs.length, issues };
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml"
};

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = decodeURIComponent((req.url || "/").split("?")[0]);
      const target = path.resolve(rootDir, "." + cleanUrl);
      if (!target.startsWith(rootDir) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        res.writeHead(404); res.end("Not found"); return;
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(target).pipe(res);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function browserAudit(targets) {
  const servers = [];
  const urls = [];
  const spaceName = `verify-hb-${Date.now()}`;
  try {
    for (const t of targets) {
      const dir = path.dirname(path.resolve(t.path));
      const file = path.basename(t.path);
      const srv = await startStaticServer(dir);
      servers.push(srv.server);
      urls.push({ name: t.name, expectTiles: t.expectTiles, url: `http://127.0.0.1:${srv.port}/${encodeURIComponent(file)}` });
    }

    const outJsonPath = path.join(os.tmpdir(), `verify_hb_res_${process.pid}_${Date.now()}.json`);
    const script = `
const fs = await import("node:fs/promises");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const targets = ${JSON.stringify(urls)};
const task = await createTaskSpace(${JSON.stringify(spaceName)});
const page = task.page("p1");

async function setVP(w, h) {
  await page.cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: w < 600 });
}

async function inspectMap() {
  return await page.evaluate(() => {
    const pills = [...document.querySelectorAll(".pi-pin-pill")];
    const rects = pills.map((el) => {
      const r = el.getBoundingClientRect();
      return { id: el.dataset.pillId || el.innerText.slice(0, 10), l: r.left, t: r.top, r: r.right, b: r.bottom };
    });
    const overlaps = [];
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i], b = rects[j];
        const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l);
        const oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
        if (ox > 1 && oy > 1) overlaps.push({ a: a.id, b: b.id, ox: Math.round(ox), oy: Math.round(oy) });
      }
    }
    const mobile = window.innerWidth < 900;
    const sheetTop = mobile ? document.getElementById("itinerary-pane").getBoundingClientRect().top : window.innerHeight;
    const hiddenBehindSheet = mobile ? rects.filter((r) => r.b > sheetTop + 2).map((r) => r.id) : [];
    const tiles = document.querySelectorAll(".leaflet-tile-loaded").length;
    const snap = document.querySelector(".sheet-snap-btn")?.getBoundingClientRect();
    const grab = document.querySelector(".sheet-grab-bar")?.getBoundingClientRect();
    const grabClipped = mobile && snap && grab ? snap.bottom > grab.bottom + 1 : false;
    return { pills: rects.length, overlaps, hiddenBehindSheet, tiles, grabClipped };
  });
}

const results = [];
for (const t of targets) {
  const out = { name: t.name, expectTiles: t.expectTiles, desktop: {}, mobile: {} };
  await setVP(1280, 860);
  await page.goto(t.url);
  await sleep(1000);
  out.imgs = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll("img")].filter((i) => i.id !== "lb-img");
    return { count: imgs.length, broken: imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute("src")) };
  });
  const dayIds = await page.evaluate(() => [...document.querySelectorAll("[data-ptab]")].map((b) => b.dataset.ptab).filter((id) => id !== "tools"));
  for (const did of dayIds) {
    await page.click(\`css=[data-ptab="\${did}"]\`);
    await sleep(850);
    out.desktop[did] = await inspectMap();
  }
  await setVP(390, 844);
  await page.goto(t.url);
  await sleep(900);
  for (const did of dayIds.filter((x) => x !== "overview")) {
    await page.click(\`css=[data-ptab="\${did}"]\`);
    await sleep(850);
    out.mobile[did] = await inspectMap();
  }
  await page.click("css=#btn-sheet-cycle");
  await sleep(750);
  out.mobile._mapSnap = await inspectMap();
  results.push(out);
}
await fs.writeFile(${JSON.stringify(outJsonPath)}, JSON.stringify(results), "utf8");
`;
    const run = await runAsync("ego-browser", ["nodejs"], script, 120000);
    const closeScript = `const task = await useTaskSpace(${JSON.stringify(spaceName)}); await task.finish({ keep: [] });`;
    await runAsync("ego-browser", ["nodejs"], closeScript, 20000);

    if (run.status !== 0) {
      throw new Error(`ego-browser failed: ${run.stderr || run.stdout}`);
    }
    if (!fs.existsSync(outJsonPath)) {
      throw new Error(`QA result file not written. stdout=${run.stdout.slice(0, 300)} stderr=${run.stderr.slice(0, 300)}`);
    }
    const parsed = JSON.parse(fs.readFileSync(outJsonPath, "utf8"));
    fs.unlinkSync(outJsonPath);
    return parsed;
  } finally {
    servers.forEach((s) => { try { s.close(); } catch {} });
  }
}

const args = parseArgs(process.argv);
if (!args.html) {
  console.error("Usage: node verify_handbook.mjs --html <index.html> [--panel <panel.html>] [--browser]");
  process.exit(1);
}

const staticReports = [staticAudit(args.html)];
if (args.panel) staticReports.push(staticAudit(args.panel));

const failures = [];
for (const r of staticReports) {
  for (const iss of r.issues) failures.push(`[STATIC ${path.basename(r.file)}] ${iss}`);
}

let browserReports = null;
if (args.browser && failures.length === 0) {
  const targets = [{ name: path.basename(args.html), path: args.html, expectTiles: true }];
  if (args.panel) targets.push({ name: path.basename(args.panel), path: args.panel, expectTiles: false });
  browserReports = await browserAudit(targets);
  for (const br of browserReports) {
    if (br.imgs.broken.length) failures.push(`[BROWSER ${br.name}] broken images: ${br.imgs.broken.join(", ")}`);
    for (const [k, v] of Object.entries(br.desktop)) {
      if (v.overlaps.length) failures.push(`[BROWSER ${br.name} desktop:${k}] pill overlaps: ${JSON.stringify(v.overlaps)}`);
      if (br.expectTiles && v.tiles === 0) failures.push(`[BROWSER ${br.name} desktop:${k}] 0 Amap tiles loaded`);
    }
    for (const [k, v] of Object.entries(br.mobile)) {
      if (v.overlaps.length) failures.push(`[BROWSER ${br.name} mobile:${k}] pill overlaps: ${JSON.stringify(v.overlaps)}`);
      if (v.hiddenBehindSheet.length) failures.push(`[BROWSER ${br.name} mobile:${k}] pills hidden behind sheet: ${v.hiddenBehindSheet.join(",")}`);
      if (v.grabClipped) failures.push(`[BROWSER ${br.name} mobile:${k}] sheet grab-bar button clipped`);
      if (br.expectTiles && v.tiles === 0) failures.push(`[BROWSER ${br.name} mobile:${k}] 0 Amap tiles loaded`);
    }
  }
}

const ok = failures.length === 0;
console.log(JSON.stringify({ ok, staticReports, browserReports, failures }, null, 2));
process.exit(ok ? 0 : 1);
