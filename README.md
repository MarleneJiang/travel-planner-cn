<p align="center">
  <img src="./assets/logo.svg" width="96" height="96" alt="Travel Planner CN Logo" />
</p>

<h1 align="center">Travel Planner CN · 中国旅行规划助手</h1>

<p align="center">
  <strong>跨平台中国大陆一站式旅行规划 Agent 插件 &amp; Skills 套装</strong><br />
  遵循 <a href="https://agent-plugins.org">Agent Plugins 1.0</a> 与 <a href="https://agentskills.io">Agent Skills</a> 开放标准，兼容 <code>npx plugins</code> / <code>npx skills</code> / <code>skills sync</code> / Antigravity / Codex / Claude Code / Cursor
</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/version-2.0.0-0f5c54" />
  <img alt="Skills" src="https://img.shields.io/badge/skills-7-197b70" />
  <img alt="MCP Servers" src="https://img.shields.io/badge/MCP-Amap%20%2B%20Meituan-ff8a5b" />
  <img alt="Standards" src="https://img.shields.io/badge/spec-Agent%20Plugins%201.0%20%7C%20Agent%20Skills-2b2d42" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-blue" />
</p>

---

## 核心特色

不同于只会背攻略模板的通用 Prompt，**`travel-planner-cn v2.0`** 把**真实工具链（高德地图 MCP + 美团酒旅 MCP + Ego Lite 登录态实测）**、**9 条强约束规划与实话种草法则**与**仿「圆周旅迹」双版标准 HTML 攻略流水线**打包进一套标准化的跨平台仓库，解决中国大陆自由行最常见的痛点：

- **拒绝“平台直线距离”骗局**：强制调用高德地图 MCP 实测**门到门步行米数、地铁/公交加步行总耗时、打车耗时与晚间末班车停运时间**。
- **算清全包总账**：机票自动叠加机建费（¥50）+ 当月燃油附加费 + 两端机场交通 + 托运行李额；严防“凌晨 0 点到达卧铺还要多付一晚高价房”的鸡肋夜车。
- **防刷好评 · 三级差评排雷（🟢/🟡/🔴）**：跨平台交叉核验美团 / 高德 / 携程评分反差（揭穿商住楼公寓“美团 4.8★、高德 3.8★”的好评返现水分），按致命度分级给出具体避坑备注。
- **真实作息与无障碍硬约束**：按用户真实起床时间（如 9:00 自然醒）与同行人需求（不爬山、老人/儿童、听力/感官无障碍等）过滤全行程。
- **实价实测 + 专属领券闭环**：结合美团酒旅实时供给、Ego Lite 复用登录态直查美团手机版（`i.meituan.com`）全量未打码房价/携程/12306/小红书/B站，并内置美团专属红包领券 Skill。
- **仿「圆周旅迹」双版标准 HTML 攻略 + 实机门禁（v2.0 新增）**：不再每次从零手写 HTML 导致排版回归——通过单一 `trip.json` 运行 `render_handbook.mjs` 一键生成**本地真实高德 GCJ-02 地图版（桌面点阵分屏 / 手机三档拖拽抽屉）**与**侧栏免 CSP 矢量预览版**，内置 4 色分日动线、高德交通耗时条、弹性行程开关、单站备注与 4 张马卡龙工具卡，并用 `verify_handbook.mjs --browser` 自动完成 Desktop + 390px 手机端零重叠/零遮挡/零密钥泄露门禁验收。

---

## 快速安装（按你的 AI 客户端选择）

本仓库同时对齐 **Agent Plugins 1.0.0**（[`agent-plugins.org`](https://agent-plugins.org/)）、**Vercel `npx plugins` / `npx skills`**、**Anthony Fu `skills sync`（npm 包同步）**、**`openai/plugins`** 与 **Antigravity** 官方仓库规范，一份仓库通用全生态：

| 安装方式 / 客户端 | 推荐命令 | 自动安装内容 |
| --- | --- | --- |
| **整包插件 CLI（Agent Plugins 1.0）** | `npx plugins add MarleneJiang/travel-planner-cn` | **一次带走 `7 skills + 1 rule + MCP`**（支持 Claude Code / Cursor / Codex / Grok Build / Kimi Code / Copilot CLI / VS Code） |
| **Vercel `skills` CLI（单/全量 Skills）** | `npx skills add MarleneJiang/travel-planner-cn` | 7 大 `SKILL.md` 按需分发到 Codex / Claude Code / Cursor / Antigravity / Gemini CLI / Windsurf |
| **npm 依赖同步（Anthony Fu `skills sync` 风格）** | `pnpm i -D skills github:MarleneJiang/travel-planner-cn && npx skills sync -y` | 像前端依赖一样通过 `package.json` 自动同步全部 7 个 Skills 并用 `skills-lock.json` 锁版本 |
| **Antigravity 原生插件** | 克隆至 `~/.gemini/config/plugins/travel-planner-cn` + `install.sh` | 完整插件（`plugin.json` + 7 Skills + `rules/AGENTS.md` + 2 大 MCP 一体化） |
| **OpenAI Codex / Claude Code / Cursor 手动接入** | `codex mcp add` / `claude mcp add` / `npx add-mcp` | 精确自定义 MCP 路径与环境变量 |

> **安全提示**：本仓库已完全脱敏，**不包含任何真实 API Key 或个人 Token**（`mcp.json` 与 `.mcp.json` 仅使用环境变量 `${AMAP_MAPS_API_KEY}`）。安装后请按下一节 [Token 与凭证申请配置指南](#token-与凭证申请配置指南) 在本机配置高德 Key 与美团 Token。

---

### 方式 1：使用 `npx plugins` 一键整包安装（推荐 · Agent Plugins 1.0.0）

适用于 **Claude Code / Cursor / OpenAI Codex / Kimi Code / Grok Build / GitHub Copilot CLI / VS Code**，一次安装 **7 个 Skills + 全局规则 + MCP 配置**：

```bash
# 1. 预览本仓库内可安装的插件组件（应显示：7 skills, 1 rule, mcp）
npx plugins discover MarleneJiang/travel-planner-cn

# 2. 一键安装（自动检测本机客户端，或用 --target 指定 codex / cursor / claude-code）
npx plugins add MarleneJiang/travel-planner-cn
npx plugins add MarleneJiang/travel-planner-cn --target codex
npx plugins add MarleneJiang/travel-planner-cn --target cursor

# 3. 导出高德地图 Web 服务 Key 环境变量（建议写入 ~/.zshrc 或 ~/.bashrc）
export AMAP_MAPS_API_KEY="<YOUR_AMAP_MAPS_API_KEY>"

# 4. 安装美团酒旅 CLI 与 Python httpx（并按下方指南配置 ~/.config/meituan-travel/config.json）
npm i -g @meituan-travel/travel-cli
python3 -m pip install httpx
```

---

### 方式 2：使用 Vercel `skills` CLI 或 npm `skills sync`（Anthony Fu 工作流）

#### A. 直接从 GitHub 安装 Skills（`npx skills add`）

```bash
# 1. 交互式安装全部 7 个旅行 Skills（自动选择客户端与安装作用域）
npx skills add MarleneJiang/travel-planner-cn

# 2. 或直接指定目标客户端：
npx skills add MarleneJiang/travel-planner-cn -a codex
npx skills add MarleneJiang/travel-planner-cn -a claude-code
npx skills add MarleneJiang/travel-planner-cn -a cursor
npx skills add MarleneJiang/travel-planner-cn -a antigravity

# 3. 也可以按需只安装某一个 Skill：
npx skills add MarleneJiang/travel-planner-cn --skill cn-itinerary-builder
npx skills add MarleneJiang/travel-planner-cn --skill cn-travel-handbook-html
```

#### B. 作为项目 npm 依赖自动同步（参考 `antfu/skills-pack` + `skills sync`）

本仓库根目录已配置规范的 [`package.json`](./package.json)，支持像 `@antfu/skills` 一样把整套旅行 Skills 作为开发依赖接入项目并自动同步：

```bash
pnpm i -D skills github:MarleneJiang/travel-planner-cn
```

在你的项目 `package.json` 中加入 `prepare` 钩子：

```json
{
  "scripts": {
    "prepare": "skills sync -y"
  }
}
```

运行 `pnpm i` 或 `npx skills sync -y` 后，CLI 会自动从 `node_modules/travel-planner-cn/skills/` 将全部 7 个 Skills 链接同步到 `.agents/skills/` 及已安装的 AI 客户端目录，并生成 `skills-lock.json` 锁定版本。

> 若仅通过 `skills` CLI 安装了 Skills，可通过 `npx -y add-mcp "https://mcp.amap.com/mcp?key=<YOUR_AMAP_MAPS_API_KEY>" -g` 或下方各客户端指令单独绑定高德与美团 MCP Server。

---

### 方式 3：Antigravity 原生插件安装（最完整体验）

#### macOS / Linux（一键脚本）

```bash
git clone https://github.com/MarleneJiang/travel-planner-cn.git ~/.gemini/config/plugins/travel-planner-cn
cd ~/.gemini/config/plugins/travel-planner-cn
bash install.sh --target antigravity
```

脚本会自动完成：
1. 检查/安装 `@meituan-travel/travel-cli`（`mttravel`）与 Python `httpx`；
2. 无回显引导输入高德地图 MCP Key 与美团酒旅 API Token；
3. 自动探测当前 `node` 绝对路径（兼容 `nvm` / `fnm` / `volta` / Homebrew），生成 `~/.gemini/config/plugins/travel-planner-cn/mcp_config.json`（权限 `0600`）；
4. 安全写入 `~/.config/meituan-travel/config.json`（权限 `0600`）。

安装后打开 Antigravity → **Customizations / Plugins**，确认启用 **`travel-planner-cn`**（如列表暂未刷新可重启桌面端），即可在 **MCP Servers** 中看到 `travel-planner-cn_amap` 与 `travel-planner-cn_meituan`。

#### Windows（PowerShell 手动安装）

```powershell
git clone https://github.com/MarleneJiang/travel-planner-cn.git "$env:USERPROFILE\.gemini\config\plugins\travel-planner-cn"
cd "$env:USERPROFILE\.gemini\config\plugins\travel-planner-cn"
Copy-Item mcp_config.example.json mcp_config.json
npm i -g @meituan-travel/travel-cli
python -m pip install httpx
```

然后编辑 `mcp_config.json`，将 `<YOUR_AMAP_MAPS_API_KEY>` 替换为你的高德 Web 服务 Key，将 `<YOUR_HOME>` 替换为你的用户目录绝对路径（例如 `C:/Users/你的用户名`）。

---

### 方式 4：OpenAI Codex CLI / Codex Plugin 安装

仓库根目录已按 `openai/plugins` 规范内置 `.codex-plugin/plugin.json`、`.agents/plugins/marketplace.json`、`AGENTS.md` 与 `codex.config.example.toml`。

#### 快捷安装（推荐）

```bash
# 1. 使用 Vercel skills CLI 安装全部 7 个 Skills 到 Codex
npx skills add MarleneJiang/travel-planner-cn -a codex

# 2. 下载本仓库（用于部署美团酒旅本地 MCP 桥接脚本）并安装外部依赖
git clone https://github.com/MarleneJiang/travel-planner-cn.git ~/.agents/travel-planner-cn
npm i -g @meituan-travel/travel-cli
python3 -m pip install httpx

# 3. 使用 codex 官方命令注册 2 大 MCP Server（将占位符替换为你的真实高德 Key）
codex mcp add amap --url "https://mcp.amap.com/mcp?key=<YOUR_AMAP_MAPS_API_KEY>"
codex mcp add meituan -- "$(command -v node)" "$HOME/.agents/travel-planner-cn/scripts/meituan-travel-mcp.mjs"
```

或者直接克隆后运行一键脚本：

```bash
git clone https://github.com/MarleneJiang/travel-planner-cn.git /tmp/travel-planner-cn
bash /tmp/travel-planner-cn/install.sh --target codex
```

你也可以参考 [`codex.config.example.toml`](./codex.config.example.toml)，手动将 `[mcp_servers.amap]` 与 `[mcp_servers.meituan]` 追加到 `~/.codex/config.toml`；若希望每次 Codex 会话自动遵守 7 条旅行规划硬约束，可将根目录 [`AGENTS.md`](./AGENTS.md) 合并到 `~/.codex/AGENTS.md` 或当前工作区根目录。

---

### 方式 5：Claude Code 原生插件市场安装

仓库根目录已按 `vercel/vercel-plugin` 规范内置 `.claude-plugin/plugin.json`、`.claude-plugin/marketplace.json` 与零密钥 `.mcp.json`。

```bash
# 1. 注册插件市场（或在 Claude Code 会话内执行 /plugin marketplace add MarleneJiang/travel-planner-cn）
claude plugin marketplace add MarleneJiang/travel-planner-cn
# 然后在 Claude Code 会话内安装：
# /plugin install travel-planner-cn@travel-planner-cn

# （备选）也可以直接通过 npx skills 安装 Skills：
# npx skills add MarleneJiang/travel-planner-cn -a claude-code

# 2. 部署美团酒旅 MCP 桥接脚本与依赖
git clone https://github.com/MarleneJiang/travel-planner-cn.git ~/.agents/travel-planner-cn
npm i -g @meituan-travel/travel-cli
python3 -m pip install httpx

# 3. 使用 claude 官方命令注册 2 大 MCP Server
claude mcp add --transport http amap "https://mcp.amap.com/mcp?key=<YOUR_AMAP_MAPS_API_KEY>"
claude mcp add --transport stdio meituan -- "$(command -v node)" "$HOME/.agents/travel-planner-cn/scripts/meituan-travel-mcp.mjs"
```

---

### 方式 6：Cursor / Windsurf / Gemini CLI 等其他客户端

```bash
# 1. 安装 Skills（将 cursor 替换为你的客户端标识，或省略 -a 交互选择）
npx skills add MarleneJiang/travel-planner-cn -a cursor

# 2. 克隆仓库并安装依赖
git clone https://github.com/MarleneJiang/travel-planner-cn.git ~/.agents/travel-planner-cn
npm i -g @meituan-travel/travel-cli
python3 -m pip install httpx
```

在客户端的 MCP 配置文件（如 Cursor 的 `~/.cursor/mcp.json`）中添加：

```json
{
  "mcpServers": {
    "amap": {
      "url": "https://mcp.amap.com/mcp?key=<YOUR_AMAP_MAPS_API_KEY>"
    },
    "meituan": {
      "command": "node",
      "args": [
        "<YOUR_HOME>/.agents/travel-planner-cn/scripts/meituan-travel-mcp.mjs"
      ]
    }
  }
}
```

> 使用 `nvm` / `fnm` / `volta` 管理 Node.js 的 macOS/Linux 用户，建议将上方 `"command": "node"` 替换为 `which node` 返回的绝对路径，防止桌面 GUI 客户端找不到 `node`。

---

## Token 与凭证申请配置指南

整套插件涉及 **3 类外部凭证**（其中高德 Key 为核心必配，美团酒旅 Token 强烈推荐，美团领券按需登录）以及 **1 项可选浏览器增强（Ego Lite）**：

| 凭证 / 能力 | 必要程度 | 申请入口 | 本机保存位置 | 权限要求 | 是否提交 Git |
| --- | --- | --- | --- | --- | --- |
| **高德地图 MCP Key** | 必填 | [高德开放平台控制台](https://lbs.amap.com/) | 各客户端 `mcp_config.json` / `~/.codex/config.toml` | `0600` | ❌ 严禁提交 |
| **美团酒旅 API Token** | 推荐 | [美团开发者中心 Token 页](https://developer.meituan.com/zh/v2/dev/token) | `~/.config/meituan-travel/config.json` | `0600` | ❌ 严禁提交 |
| **美团专属领券登录态** | 可选 | 首次触发领券时通过手机短信验证码自动登录 | `~/.xiaomei-workspace/auth_tokens.json` | `0600` | ❌ 严禁提交 |
| **Ego Lite (`ego-browser`)** | 推荐增强 | 本机已登录浏览器会话，无需配置任何网站 Token/密码 | 浏览器本地 Profile | 本机隔离 | ❌ 无需配置 |

---

### 1. 高德地图 MCP Key（必填）

用于：POI 搜索、高德真实评分交叉核验（防刷好评）、精确 GCJ-02 坐标、步行/公交地铁/驾车门到门实测耗时与实时天气查询。

1. 访问 [高德开放平台控制台](https://lbs.amap.com/)，注册账号并完成实名认证（个人开发者选择支付宝认证通常即时通过）。
2. 进入左侧 **「应用管理」→「我的应用」**，点击右上角 **「创建新应用」**（名称如 `TravelPlanner`，类型选「出行」或「其他」）。
3. 在新建应用下点击 **「添加 Key」**：
   - **Key 名称**：如 `amap-mcp`
   - **服务平台**：⚠️ **必须选择「Web 服务」**（不要选「Web端(JS API)」或「Android/iOS」，否则调用 MCP 会报 `USERKEY_PLAT_NOMATCH`）
   - **IP 白名单**：个人本机使用建议留空
4. 复制生成的 32 位 Key，填入对应客户端配置：
   - **Streamable HTTP 接入（推荐，零依赖）**：
     ```json
     "amap": {
       "url": "https://mcp.amap.com/mcp?key=<YOUR_AMAP_MAPS_API_KEY>"
     }
     ```
   - **备选：通过环境变量 + `npx` Stdio 接入（适合不想把 Key 写进 URL 的场景）**：
     ```json
     "amap": {
       "command": "npx",
       "args": ["-y", "@amap/amap-maps-mcp-server"],
       "env": {
         "AMAP_MAPS_API_KEY": "<YOUR_AMAP_MAPS_API_KEY>"
       }
     }
     ```

---

### 2. 美团酒旅 API Token（推荐）

用于：`meituan_travel_query` MCP 工具与 `mttravel` CLI，查询美团酒旅实时酒店、门票、机火与攻略数据。

1. 全局安装美团酒旅官方 CLI（需 Node.js v18+）：
   ```bash
   npm i -g @meituan-travel/travel-cli
   ```
2. 前往 [美团开发者中心创建 Token](https://developer.meituan.com/zh/v2/dev/token)，完成个人开发者入驻并生成 API Token。
3. 将 Token 安全写入本机 `~/.config/meituan-travel/config.json`（切勿写入插件源码或提交到 Git）：

   **macOS / Linux：**
   ```bash
   mkdir -p ~/.config/meituan-travel
   cat > ~/.config/meituan-travel/config.json <<'EOF'
   {
     "key": "<YOUR_MEITUAN_TRAVEL_TOKEN>"
   }
   EOF
   chmod 600 ~/.config/meituan-travel/config.json
   ```

   **Windows（PowerShell）：**
   ```powershell
   New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.config\meituan-travel" | Out-Null
   '{"key":"<YOUR_MEITUAN_TRAVEL_TOKEN>"}' | Set-Content -Encoding UTF8 "$env:USERPROFILE\.config\meituan-travel\config.json"
   ```

4. 验证 CLI 是否可用：
   ```bash
   mttravel 北京 "故宫附近推荐的景点"
   ```
   > `scripts/meituan-travel-mcp.mjs` 会在运行时自动按 `MTTRAVEL_BIN` 环境变量 → 当前 `node` 同级 `bin` 目录 → 系统 `PATH` 的顺序寻找 `mttravel`，并对所有错误输出自动脱敏，确保 Token 绝不泄漏到对话日志。

---

### 3. 美团专属领券账号登录（可选 · 按需配置）

`skills/meituan-fenxiao-promotion-coupon` 内置了官方美团领券脚本（含官方公开 Skill 场景标识 `scripts/config.json` 中的 `aiScene`，**不含任何个人账号凭证**）。

1. 安装 Python `httpx` 依赖：
   ```bash
   python3 -m pip install httpx
   ```
2. **无需提前手动配置 Token**。在对话框说「帮我领美团专属红包」时：
   - Agent 会先展示服务协议，确认「同意」后引导输入美团绑定手机号与短信验证码；
   - 登录凭证仅保存在本机 `~/.xiaomei-workspace/auth_tokens.json`（权限 `0600`）；
   - 随时可说「退出登录」清除 `user_token`，或说「清除设备标识」清除全部本地凭证。

---

### 4. Ego Lite（`ego-browser`）登录态实测（可选增强）

在以下高频场景中，单纯靠公开搜索或接口往往拿不到真实数据：
- **美团全量未打码房价**：`mttravel` CLI 每次只返回 3–5 家精选且价格常脱敏为 `￥2XX起/晚`，而 `hotel.meituan.com` 桌面端易触发 403；通过 Ego Lite 访问美团手机网页版（`https://i.meituan.com/awp/h5/hotel/search/search.html`）可直接拉取精确入住日期的全量真实报价。
- **12306 余票 / 携程比价 / 小红书 & B 站评论区真实差评排雷**：复用用户本机浏览器已登录态，无需向 Agent 提供账号密码或 Cookie。

如你的客户端安装了 `ego-browser`（Ego Lite）Skill，插件会自动协同调用；如未安装，其余高德 MCP、美团酒旅 MCP、行程规划与手账 HTML 生成能力仍可独立正常工作。

---

## 仓库架构

本仓库采用**一份核心内容 + 多端标准清单适配**的架构（同时兼容 Agent Plugins 1.0.0、`npx plugins`、`npx skills` / `skills sync`、OpenAI `openai/plugins`、Claude Code 与 Antigravity）：

```text
travel-planner-cn/
├── README.md                              # 完整安装、Token 配置与多客户端使用指南
├── LICENSE                                # MIT 开源协议
├── .gitignore                             # 严格屏蔽 mcp_config.json / .env / 缓存 / 本地密钥
├── package.json                           # npm 包清单（支持 skills sync 自动同步 & bin 导出）
├── AGENTS.md                              # 通用全局规则（Codex / Cursor / Gemini CLI / 团队协作）
├── plugin.json                            # Antigravity 原生插件清单
├── mcp.json                               # Agent Plugins 1.0.0 标准 MCP 声明（零密钥，仅用环境变量）
├── .mcp.json                              # npx plugins / Claude Code / Codex MCP 声明（零密钥，仅用环境变量）
├── .claude-plugin/
│   ├── plugin.json                        # Claude Code 插件清单
│   └── marketplace.json                   # Claude Code 插件市场索引
├── .codex-plugin/
│   └── plugin.json                        # OpenAI Codex 插件清单
├── .agents/
│   └── plugins/
│       └── marketplace.json               # Codex 仓库/用户级插件市场索引
├── mcp_config.example.json                # Antigravity / Cursor MCP 脱敏模板
├── codex.config.example.toml              # Codex CLI (~/.codex/config.toml) MCP 脱敏模板
├── install.sh                             # macOS / Linux 一键安装与脱敏配置脚本
├── assets/
│   └── logo.svg                           # 插件矢量图标（10% 安全边距，适配明暗主题）
├── rules/
│   └── AGENTS.md                          # Antigravity 插件内置规则（启用即自动生效）
├── scripts/
│   └── meituan-travel-mcp.mjs             # 美团酒旅 Stdio MCP Server（跨平台自动寻址 + 输出脱敏）
└── skills/                                # Agent Skills 标准目录（npx skills / skills sync 自动扫描）
    ├── cn-destination-recommender/        # 目的地横向比选
    ├── cn-transport-hotel-searcher/       # 大交通总账 + 酒店选区 + 跨平台排雷
    ├── cn-social-guide-researcher/        # 小红书/B站灵感挖掘 + 三级差评排雷
    ├── cn-itinerary-builder/              # 片区聚类逐日行程 + 检修/末班车核验
    ├── cn-travel-handbook-html/           # v2.0 仿「圆周旅迹」双版标准 HTML 模板 + 渲染与质检流水线
    │   ├── SKILL.md                       # 标准化 SOP 与 trip.json Schema 规范
    │   ├── assets/vendor/leaflet.{js,css} # 本地离线 Leaflet（零外网 CDN）
    │   ├── templates/
    │   │   ├── amap-handbook.template.html    # 本地真实高德 GCJ-02 分屏/三档抽屉模板
    │   │   └── panel-handbook.template.html   # 侧栏免 CSP 阻拦矢量地图预览模板
    │   └── scripts/
    │       ├── render_handbook.mjs        # trip.json 校验 + 双版渲染 + 静态资源自动打包
    │       └── verify_handbook.mjs        # 静态语法/零泄露 + Ego Lite 双端实机质检门禁
    ├── meituan-travel/                    # 美团酒旅实时供给查询与合规展示
    └── meituan-fenxiao-promotion-coupon/  # 美团专属红包领券 + 定时提醒 + 诊断工具
```

---

## 内置能力一览

### 2 大 MCP 服务器

| MCP 名称 | 协议 | 核心能力 |
| --- | --- | --- |
| **`amap`**（高德地图 MCP） | Streamable HTTP | POI 检索、商家高德真实评分与精确 GCJ-02 坐标、步行/公交地铁/驾车门到门路径耗时测算、实时天气 |
| **`meituan`**（美团酒旅 MCP） | Stdio（Node.js 封装 `mttravel`） | `meituan_travel_query(city, query)` 实时查询酒店推荐、景区门票、机火交通与旅行攻略，自动读取 `~/.config/meituan-travel/config.json` |

### 7 大核心 Skills

| Skill | 触发场景 | 核心能力 |
| --- | --- | --- |
| `cn-destination-recommender` | 选目的地、多城对比 | 结合 2–3h 高铁圈/直飞耗时、节假日调休拥挤度、季节气候与同行人约束横向对比 3–4 个城市 |
| `cn-transport-hotel-searcher` | 查大交通、比机火、选住宿片区与酒店排雷 | 12306 高铁（含候补与买长乘短）与含税机票全包总账、美团 H5 & 携程精确日期未打码实价、美团/高德/携程跨平台评分反差体检、高德门到门步行与末班车核查 |
| `cn-social-guide-researcher` | 搜好玩的、看小红书/B站攻略、避雷与防刷好评 | 挖掘二刷小众体验与近期实况天气/排队、软广过滤、**🟢/🟡/🔴 三级差评致命度排雷**并二次核真 |
| `cn-itinerary-builder` | 排逐日行程、优化动线 | 按地理片区聚类防折返，严格遵循自然醒作息与无障碍偏好，核对周一闭馆、索道检修、放票时间与 21:30 后末班车兜底 |
| `cn-travel-handbook-html` | 做旅行可视化网页、固化随身攻略 | **v2.0 标准模板流水线**：从单一 `trip.json` 经 `render_handbook.mjs` 一键生成仿「圆周旅迹」双版互动攻略（本地真实高德地图 `index.html` + 侧栏免 CSP 矢量预览版），支持桌面点阵分屏、手机三档拖拽抽屉、4 色分日动线、高德交通条、弹性开关、随手备注与 4 张马卡龙工具卡，并经 `verify_handbook.mjs --browser` 实机门禁验收 |
| `meituan-travel` | 查美团实时酒店/门票/机火/攻略 | 通过 `meituan_travel_query` / `mttravel` 获取美团实时供给，严格遵循零删减、图片内嵌、价格原样输出与合规标注 |
| `meituan-fenxiao-promotion-coupon` | 领美团专属大额红包/优惠券、每日提醒 | 覆盖吃喝玩乐酒旅全场景领券、活动查询与定时提醒，附独立 `DOCTOR.md` 排障手册 |

---

## 示例提问

安装并配置好 Key / Token 后，可直接尝试以下提问：

- 「帮我查这周末长沙五一广场附近 500 元内高分酒店，用美团实测未打码价格，再用高德评分排雷并算清到地铁站的真实步行距离」
- 「元旦从广州和杭州双城出发玩 3 天，上午 10 点才出门、不想爬坡，帮我比选 3 个目的地并算清高铁机票全包总账」
- 「搜一下小红书和 B 站最近一周张家界的实拍天气、索道有没有检修，顺便帮我避雷网红客栈」
- 「把确认好的 3 天行程做成方便手机随身看的离线互动手账和高德飞线地图 HTML」
- 「订酒店前帮我领一波美团专属红包」

---

## 常见问题排查（FAQ）

1. **桌面客户端报错 `spawn node ENOENT` 或找不到 `mttravel`**
   - 原因：使用 `nvm` / `fnm` / `volta` 安装 Node.js 时，GUI 桌面应用默认不会加载 shell 的 `PATH`。
   - 解决：在终端运行 `which node` 获取绝对路径（如 `/Users/<你>/.nvm/versions/node/v22.x.x/bin/node`），填入 MCP 配置的 `command` 字段（`install.sh` 会自动处理）；若 `mttravel` 不在 `node` 同级目录，可在 MCP 配置的 `env` 中额外传入 `"MTTRAVEL_BIN": "<which mttravel 的结果>"`。
2. **高德 MCP 报错 `INVALID_USER_KEY` 或 `USERKEY_PLAT_NOMATCH`**
   - 确认高德控制台添加 Key 时「服务平台」选的是 **Web 服务**，而非 JS API 或移动端 Key；同时确认 URL 中 `key=` 后无多余空格。
3. **`meituan_travel_query` 提示 Token 失效或超时**
   - 检查 `~/.config/meituan-travel/config.json` 是否为合法 JSON `{"key":"..."}` 且权限为 `0600`；失效请前往 [美团开发者中心](https://developer.meituan.com/zh/v2/dev/token) 重新生成。该接口正常耗时 30–120 秒，高峰期偶尔超时可换个更具体的问法重试。
4. **美团领券 Skill 报错 `No module named 'httpx'`**
   - 运行 `python3 -m pip install httpx` 即可；如需进一步诊断，在对话中发送「分销诊断」会触发 `references/DOCTOR.md` 分层排查。

---

## 隐私与开源合规说明

- 本仓库所有示例代码、配置模板与脚本均已彻底脱敏，不含任何个人 API Key、Token、账号信息或本机用户路径。
- 如你 Fork 或基于本仓库二次定制，请务必保持 `mcp_config.json`、`.env`、`auth_tokens.json` 在 `.gitignore` 忽略列表中，且切勿在 `mcp.json` / `.mcp.json` 中硬编码真实 Key（保持使用 `${AMAP_MAPS_API_KEY}` 环境变量占位）。
- `meituan-fenxiao-promotion-coupon` 子目录遵循其附带的 [`terms-of-service.md`](./skills/meituan-fenxiao-promotion-coupon/terms-of-service.md) 使用规范，原始脚本逻辑未作篡改。
