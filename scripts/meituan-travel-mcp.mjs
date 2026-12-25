#!/usr/bin/env node
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";

const NODE_BIN_DIR = path.dirname(process.execPath);
const MTTRAVEL_CMD = process.platform === "win32" ? "mttravel.cmd" : "mttravel";
const TOKEN_FILE = path.join(os.homedir(), ".config", "meituan-travel", "config.json");

function resolveMttravelBin() {
  if (process.env.MTTRAVEL_BIN && fs.existsSync(process.env.MTTRAVEL_BIN)) {
    return process.env.MTTRAVEL_BIN;
  }
  const sibling = path.join(NODE_BIN_DIR, MTTRAVEL_CMD);
  if (fs.existsSync(sibling)) {
    return sibling;
  }
  return MTTRAVEL_CMD;
}

const TOOLS = [
  {
    name: "meituan_travel_query",
    description:
      "查询美团酒旅实时数据（酒店推荐与房价、门票套票、机火交通、足浴/汤泉/景点与旅行攻略）。调用耗时约 30-120 秒。结果必须严格遵守 meituan-travel Skill 的零删减、图片内嵌、价格原样输出与合规标注规范。",
    inputSchema: {
      type: "object",
      properties: {
        city: {
          type: "string",
          description: "定位或目标城市中文名，例如：长沙、张家界、北京",
        },
        query: {
          type: "string",
          description: "尽量具体的旅行查询需求（包含入住/出行日期、片区、预算、偏好等）",
        },
      },
      required: ["city", "query"],
    },
  },
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function redactToken(text) {
  try {
    if (fs.existsSync(TOKEN_FILE)) {
      const cfg = JSON.parse(fs.readFileSync(TOKEN_FILE, "utf8"));
      if (cfg.key && cfg.key.length > 8) {
        return text.split(cfg.key).join("<REDACTED_TOKEN>");
      }
    }
  } catch {}
  return text;
}

function runMttravel(city, query) {
  return new Promise((resolve) => {
    if (!fs.existsSync(TOKEN_FILE)) {
      resolve({
        isError: true,
        text: "美团酒旅 Token 未设置：请先配置 ~/.config/meituan-travel/config.json（权限 0600，格式 {\"key\":\"<YOUR_TOKEN>\"}）。",
      });
      return;
    }
    const bin = resolveMttravelBin();
    const envPath = [NODE_BIN_DIR, process.env.PATH || ""].filter(Boolean).join(path.delimiter);
    const child = spawn(bin, [city, query], {
      env: { ...process.env, PATH: envPath },
      stdio: ["ignore", "pipe", "pipe"],
      shell: process.platform === "win32",
    });
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      resolve({
        isError: true,
        text: "请求超时啦（>150s），当前查询人数较多，请换个问法或稍后再试。",
      });
    }, 150000);

    child.stdout.on("data", (d) => (out += d.toString()));
    child.stderr.on("data", (d) => (err += d.toString()));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({
        isError: true,
        text: `调用 mttravel 失败（请确认已执行 npm i -g @meituan-travel/travel-cli）: ${redactToken(e.message)}`,
      });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      const cleanOut = redactToken(out.trim());
      const cleanErr = redactToken(err.trim());
      if (code === 0 && cleanOut) {
        resolve({ isError: false, text: cleanOut });
      } else {
        resolve({
          isError: true,
          text: cleanOut || cleanErr || `mttravel 退出码 ${code}，返回为空。`,
        });
      }
    });
  });
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  if (!line.trim()) return;
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    return;
  }
  const { id, method, params } = req;
  if (method === "notifications/initialized" || id === undefined) return;

  if (method === "initialize") {
    send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-03-26",
        capabilities: { tools: {} },
        serverInfo: { name: "travel-planner-cn-meituan", version: "1.6.0" },
      },
    });
    return;
  }

  if (method === "ping") {
    send({ jsonrpc: "2.0", id, result: {} });
    return;
  }

  if (method === "tools/list") {
    send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    return;
  }

  if (method === "tools/call") {
    const name = params?.name;
    const args = params?.arguments || {};
    if (name !== "meituan_travel_query") {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } });
      return;
    }
    const city = String(args.city || "北京").trim();
    const query = String(args.query || "").trim();
    if (!query) {
      send({
        jsonrpc: "2.0",
        id,
        result: { isError: true, content: [{ type: "text", text: "缺少 query 参数" }] },
      });
      return;
    }
    const res = await runMttravel(city, query);
    send({
      jsonrpc: "2.0",
      id,
      result: {
        isError: res.isError,
        content: [{ type: "text", text: res.text }],
      },
    });
    return;
  }

  send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Unsupported method: ${method}` } });
});
