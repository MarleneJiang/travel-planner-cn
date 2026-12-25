#!/usr/bin/env bash
set -euo pipefail

# 中国旅行规划助手 (travel-planner-cn) 跨平台安装与脱敏配置脚本
# 支持：Antigravity / OpenAI Codex / Claude Code / Cursor

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET="${1:-}"
SKIP_DEPS="false"

usage() {
  cat <<'EOF'
用法: bash install.sh [--target antigravity|codex|claude|cursor|all] [--skip-deps]

选项:
  --target <client>   目标 AI 客户端（antigravity / codex / claude / cursor / all）
                      不传则默认进入交互式选择
  --skip-deps         跳过 Node CLI (@meituan-travel/travel-cli) 与 Python httpx 检查安装
  -h, --help          显示此帮助
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --target)
      TARGET="${2:-}"
      shift 2
      ;;
    --skip-deps)
      SKIP_DEPS="true"
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "未知参数: $1" >&2
      usage
      exit 1
      ;;
  esac
done

echo "============================================================"
echo "  中国旅行规划助手 (travel-planner-cn) 安装与配置向导"
echo "============================================================"
echo ""

if [[ -z "$TARGET" ]]; then
  echo "请选择要安装的 AI 客户端："
  echo "  1) Antigravity（推荐：完整插件 + Rules + 2 大 MCP）"
  echo "  2) OpenAI Codex（安装 7 大 Skills + 生成 Codex MCP 配置）"
  echo "  3) Claude Code（安装 7 大 Skills + 生成 Claude MCP 配置）"
  echo "  4) Cursor（安装 7 大 Skills + 输出 MCP JSON 配置）"
  echo "  5) 全部配置（Antigravity + Codex + Claude Code）"
  read -r -p "请输入选项 [1-5，默认 1]: " choice
  case "${choice:-1}" in
    1) TARGET="antigravity" ;;
    2) TARGET="codex" ;;
    3) TARGET="claude" ;;
    4) TARGET="cursor" ;;
    5) TARGET="all" ;;
    *) echo "无效选项"; exit 1 ;;
  esac
fi

NODE_BIN="$(command -v node || true)"
NPM_BIN="$(command -v npm || true)"
PY_BIN="$(command -v python3 || true)"

if [[ -z "$NODE_BIN" ]]; then
  echo "❌ 未检测到 Node.js（需要 v18+，推荐 v22+）。请先安装 Node.js 后重试。" >&2
  exit 1
fi
echo "✅ 检测到 Node.js: $NODE_BIN ($("$NODE_BIN" -v))"

# 1. 可选安装前置依赖
if [[ "$SKIP_DEPS" != "true" ]]; then
  echo ""
  echo "── 步骤 1/4：检查外部 CLI 与 Python 依赖 ──"
  if command -v mttravel >/dev/null 2>&1; then
    echo "✅ 已安装 mttravel CLI: $(command -v mttravel)"
  elif [[ -n "$NPM_BIN" ]]; then
    read -r -p "未检测到 @meituan-travel/travel-cli (mttravel)，是否现在全局安装？[Y/n]: " install_mt
    if [[ "${install_mt:-Y}" =~ ^[Yy]$ ]]; then
      "$NPM_BIN" i -g @meituan-travel/travel-cli
    else
      echo "⏭️  已跳过 mttravel 安装（稍后可执行：npm i -g @meituan-travel/travel-cli）"
    fi
  fi

  if [[ -n "$PY_BIN" ]]; then
    if "$PY_BIN" -c "import httpx" >/dev/null 2>&1; then
      echo "✅ Python httpx 已就绪"
    else
      read -r -p "未检测到 Python httpx（美团领券 Skill 依赖），是否现在安装？[Y/n]: " install_httpx
      if [[ "${install_httpx:-Y}" =~ ^[Yy]$ ]]; then
        "$PY_BIN" -m pip install --user httpx || "$PY_BIN" -m pip install httpx
      else
        echo "⏭️  已跳过 httpx 安装（稍后可执行：python3 -m pip install httpx）"
      fi
    fi
  else
    echo "⚠️  未检测到 python3，美团领券 Skill 将无法运行（其余旅行规划与高德/美团酒旅能力不受影响）。"
  fi
fi

# 2. 交互式读取密钥（静默无回显，不落入命令历史与日志）
echo ""
echo "── 步骤 2/4：配置 API Key / Token（输入内容已隐藏，可直接回车留空稍后填写） ──"
echo "  · 高德地图 MCP Key（服务平台务必选「Web 服务」）：https://lbs.amap.com/"
read -r -s -p "请输入高德地图 Web 服务 Key（留空则写入占位符）: " AMAP_KEY
echo ""
AMAP_KEY_VALUE="${AMAP_KEY:-<YOUR_AMAP_MAPS_API_KEY>}"

echo "  · 美团酒旅 API Token：https://developer.meituan.com/zh/v2/dev/token"
read -r -s -p "请输入美团酒旅 API Token（留空则跳过写入 ~/.config/meituan-travel/config.json）: " MEITUAN_TOKEN
echo ""

if [[ -n "$MEITUAN_TOKEN" ]]; then
  mkdir -p "$HOME/.config/meituan-travel"
  MEITUAN_TOKEN_ENV="$MEITUAN_TOKEN" "$NODE_BIN" -e '
    const fs = require("node:fs");
    const path = require("node:path");
    const file = path.join(process.env.HOME, ".config", "meituan-travel", "config.json");
    fs.writeFileSync(file, JSON.stringify({ key: process.env.MEITUAN_TOKEN_ENV }, null, 2) + "\n", { mode: 0o600 });
    fs.chmodSync(file, 0o600);
  '
  echo "✅ 美团酒旅 Token 已安全写入 ~/.config/meituan-travel/config.json（权限 0600）"
elif [[ -f "$HOME/.config/meituan-travel/config.json" ]]; then
  echo "✅ 检测到本机已存在 ~/.config/meituan-travel/config.json，保持不变"
else
  echo "⏭️  未写入美团酒旅 Token（稍后可在对话中按引导写入，或手动创建 ~/.config/meituan-travel/config.json）"
fi

# 辅助函数：复制通用插件桥接脚本与 Skills
SHARED_HOME="$HOME/.agents/travel-planner-cn"
install_shared_mcp_bridge() {
  mkdir -p "$SHARED_HOME/scripts"
  cp "$SCRIPT_DIR/scripts/meituan-travel-mcp.mjs" "$SHARED_HOME/scripts/meituan-travel-mcp.mjs"
  chmod +x "$SHARED_HOME/scripts/meituan-travel-mcp.mjs"
}

sync_skills_to() {
  local dest_skills="$1"
  mkdir -p "$dest_skills"
  for skill_dir in "$SCRIPT_DIR"/skills/*; do
    [[ -d "$skill_dir" ]] || continue
    local name
    name="$(basename "$skill_dir")"
    rm -rf "$dest_skills/$name"
    cp -R "$skill_dir" "$dest_skills/$name"
  done
}

# 3. 按目标客户端部署
echo ""
echo "── 步骤 3/4：部署插件 / Skills 与 MCP 配置 ──"

install_antigravity() {
  local dest="$HOME/.gemini/config/plugins/travel-planner-cn"
  if [[ "$SCRIPT_DIR" != "$dest" ]]; then
    mkdir -p "$dest"
    rsync -a \
      --exclude='.git' \
      --exclude='mcp_config.json' \
      --exclude='.mcp.json' \
      --exclude='__pycache__' \
      --exclude='*.pyc' \
      --exclude='.DS_Store' \
      "$SCRIPT_DIR/" "$dest/"
  fi
  chmod +x "$dest/scripts/meituan-travel-mcp.mjs"

  AMAP_KEY_ENV="$AMAP_KEY_VALUE" NODE_BIN_ENV="$NODE_BIN" DEST_ENV="$dest" "$NODE_BIN" -e '
    const fs = require("node:fs");
    const path = require("node:path");
    const cfg = {
      mcpServers: {
        amap: { url: `https://mcp.amap.com/mcp?key=${process.env.AMAP_KEY_ENV}` },
        meituan: {
          command: process.env.NODE_BIN_ENV,
          args: [path.join(process.env.DEST_ENV, "scripts", "meituan-travel-mcp.mjs")]
        }
      }
    };
    const out = path.join(process.env.DEST_ENV, "mcp_config.json");
    fs.writeFileSync(out, JSON.stringify(cfg, null, 2) + "\n", { mode: 0o600 });
    fs.chmodSync(out, 0o600);
  '
  echo "✅ [Antigravity] 插件已安装至: $dest"
  echo "✅ [Antigravity] 已生成 mcp_config.json（权限 0600，自动绑定 Node 绝对路径）"
}

install_codex() {
  install_shared_mcp_bridge
  sync_skills_to "$HOME/.agents/skills"
  echo "✅ [Codex] 7 大 Skills 已安装至: $HOME/.agents/skills/"
  echo "✅ [Codex] 美团酒旅 MCP 桥接脚本已部署至: $SHARED_HOME/scripts/meituan-travel-mcp.mjs"

  if command -v codex >/dev/null 2>&1 && [[ -n "$AMAP_KEY" ]]; then
    read -r -p "检测到 codex CLI，是否自动执行 codex mcp add 注册 amap 与 meituan？[Y/n]: " reg_codex
    if [[ "${reg_codex:-Y}" =~ ^[Yy]$ ]]; then
      codex mcp add amap --url "https://mcp.amap.com/mcp?key=$AMAP_KEY" || true
      codex mcp add meituan -- "$NODE_BIN" "$SHARED_HOME/scripts/meituan-travel-mcp.mjs" || true
      echo "✅ [Codex] 已注册 amap 与 meituan MCP Server"
    fi
  else
    echo "ℹ️  [Codex] 请将以下配置加入 ~/.codex/config.toml（或使用 codex mcp add）："
    echo "    [mcp_servers.amap]"
    echo "    url = \"https://mcp.amap.com/mcp?key=<YOUR_AMAP_MAPS_API_KEY>\""
    echo "    [mcp_servers.meituan]"
    echo "    command = \"$NODE_BIN\""
    echo "    args = [\"$SHARED_HOME/scripts/meituan-travel-mcp.mjs\"]"
  fi
}

install_claude() {
  install_shared_mcp_bridge
  sync_skills_to "$HOME/.claude/skills"
  echo "✅ [Claude Code] 7 大 Skills 已安装至: $HOME/.claude/skills/"
  echo "✅ [Claude Code] 美团酒旅 MCP 桥接脚本已部署至: $SHARED_HOME/scripts/meituan-travel-mcp.mjs"

  if command -v claude >/dev/null 2>&1 && [[ -n "$AMAP_KEY" ]]; then
    read -r -p "检测到 claude CLI，是否自动执行 claude mcp add 注册 amap 与 meituan？[Y/n]: " reg_claude
    if [[ "${reg_claude:-Y}" =~ ^[Yy]$ ]]; then
      claude mcp add --transport http amap "https://mcp.amap.com/mcp?key=$AMAP_KEY" || true
      claude mcp add --transport stdio meituan -- "$NODE_BIN" "$SHARED_HOME/scripts/meituan-travel-mcp.mjs" || true
      echo "✅ [Claude Code] 已注册 amap 与 meituan MCP Server"
    fi
  else
    echo "ℹ️  [Claude Code] 注册 MCP 命令："
    echo "    claude mcp add --transport http amap \"https://mcp.amap.com/mcp?key=<YOUR_AMAP_MAPS_API_KEY>\""
    echo "    claude mcp add --transport stdio meituan -- \"$NODE_BIN\" \"$SHARED_HOME/scripts/meituan-travel-mcp.mjs\""
  fi
}

install_cursor() {
  install_shared_mcp_bridge
  sync_skills_to "$HOME/.cursor/skills"
  echo "✅ [Cursor] 7 大 Skills 已安装至: $HOME/.cursor/skills/"
  echo "ℹ️  [Cursor] 请在 ~/.cursor/mcp.json 中添加以下 mcpServers（将占位符替换为真实高德 Key）："
  cat <<EOF
    "amap": {
      "url": "https://mcp.amap.com/mcp?key=<YOUR_AMAP_MAPS_API_KEY>"
    },
    "meituan": {
      "command": "$NODE_BIN",
      "args": ["$SHARED_HOME/scripts/meituan-travel-mcp.mjs"]
    }
EOF
}

case "$TARGET" in
  antigravity) install_antigravity ;;
  codex) install_codex ;;
  claude) install_claude ;;
  cursor) install_cursor ;;
  all)
    install_antigravity
    install_codex
    install_claude
    ;;
  *)
    echo "❌ 不支持的 target: $TARGET" >&2
    exit 1
    ;;
esac

echo ""
echo "── 步骤 4/4：完成与验收提示 ──"
echo "1. 若刚才跳过填写高德 Key，请编辑对应客户端的 MCP 配置文件并替换 <YOUR_AMAP_MAPS_API_KEY>。"
echo "2. 在客户端中启用/刷新插件与 MCP（Antigravity 请前往 Customizations / Plugins 开启 travel-planner-cn）。"
echo "3. 试着提问：「帮我查这周末长沙五一广场附近 500 元内高分酒店，并用高德算一下到地铁站的真实步行距离」"
echo ""
echo "🎉 安装完成！"
