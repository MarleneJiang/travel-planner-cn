---
name: cn-travel-handbook-html
description: 将中国大陆旅行方案按「圆周旅迹风」标准交互模板与自动化流水线，一键生成手机/电脑双端随身攻略 HTML（桌面点阵分屏+右侧真实高德 GCJ-02 地图 / 手机顶部地图+底部三档可拖拽抽屉），内置 4 色分日动线、卡片间高德交通耗时条、弹性行程开关、单站随手备注、4 张马卡龙工具卡（便签/清单/账本/相册）与自动化实机质检门禁。当用户要求制作旅游攻略网页、互动地图、随身攻略 HTML 或固化方案展示页时触发。
---

# 标准化旅行随身攻略 HTML 流水线（圆周旅迹风 · 双版交付）

本 Skill 提供一套**数据驱动的标准模板、渲染脚本与实机门禁工具**，严禁每次从零手写大段 HTML/CSS/JS 导致排版回归、手机图钉重叠或抽屉遮挡。

## 一、核心交互规范（标准模板已内置）

1. **桌面分屏 / 手机三档抽屉双端自适配**
   - **桌面端（≥ 900px）**：左侧 `452px` 点阵手账时间轴（可一键收起/展开看全屏地图），右侧常驻互动地图，支持「点左侧卡片 → 地图飞跃高亮 + 弹出悬浮实景卡」与「点地图编号圆点 → 左侧自动滚至对应卡」双向同步。
   - **手机端（< 900px）**：上半屏常驻互动地图，下半屏为圆角白色抽屉，支持拖拽顶部把手或点 **`⤢ 切换视图`** 在 **地图大图态（19vh）/ 经典联动态（56vh）/ 全屏阅读态（87vh）** 之间切换；地图视野与图钉防重叠算法会自动避开抽屉高度，确保零遮挡。
2. **分日配色动线 + 卡片间高德交通耗时条**
   - 每天自动分配高识别主题色（D1 天空蓝 `#2f9cf4` / D2 暖橙 `#f48636` / D3 森绿 `#4bb543` / D4 弹性紫 `#8466ef`…），序号圆点与地图编号同步。
   - 两站之间用虚线交通胶囊标注高德实测距离与耗时（点击直接唤起高德两点导航 `uri.amap.com/navigation`）。
3. **弹性行程开关 + 随手备注 + 马卡龙 4 大工具卡**
   - 标记 `"optional": true` 的弹性/待定项目自带 **`✓ 已纳入 / + 加入路线`** 开关，用户可随时移出或加回并实时重算序号与地图路线（`localStorage` 持久化）。
   - 每站自带 **`备注 ✎`** 随手记事，并内置 **`Note 避坑便签（含一键复制订房备注）`、`CheckList 行前清单`、`Expenses 实时账本（支持用户填入未定/实付项）`、`Photo 实景相册灯箱`**。
4. **双版零妥协交付（离线双击可用 + 对话侧栏免 CSP 阻拦）**
   - **本地真实高德地图版（`index.html`）**：打包本地 `assets/vendor/leaflet.{js,css}` 与 `assets/photos/*`，使用免 Key 高德公开瓦片（矢量/卫星切换）与真实 GCJ-02 坐标，双击 `file://` 零 CORS 零外链报错。
   - **侧栏直接预览版（Artifact HTML）**：同样数据渲染出的免外网矢量互动地图版，规避预览面板 CSP 外域限制，在对话侧栏点开即刻流畅交互。

---

## 二、标准 4 步生成与验收流程（SOP）

> 所有脚本位于本 Skill 目录下（始终定位到本 `SKILL.md` 所在目录）：
> - **Antigravity**：`SKILL_DIR=~/.gemini/config/plugins/travel-planner-cn/skills/cn-travel-handbook-html`
> - **Codex / Claude Code / `npx skills` / `npx plugins`**：`SKILL_DIR` 为对应客户端安装目录（如 `.agents/skills/cn-travel-handbook-html` 或 `~/.agents/skills/cn-travel-handbook-html`）

### Step 1：准备本地实景图片
- 将核实过的酒店、景点、汤泉/体验实景图下载至本地目录（如 `<project-dir>/assets/photos/`），禁止在模板里写死易失效或防盗链的外网热链图。

### Step 2：编写结构化 `trip.json`
在项目目录（如 `<project-dir>/trip.json`）生成符合以下 Schema 的单一数据源（所有坐标须为高德 MCP 实测 GCJ-02 数值，所有相邻耗时须为高德导航实测值）：

```json
{
  "storagePrefix": "trip_unique_slug_v1",
  "meta": {
    "title": "2027 元旦双城湘行",
    "subtitle": "01.01–01.04 · 4天3晚 · 长沙+武陵源",
    "logoText": "旅",
    "pageTitle": "2027 元旦双城湘行 · 4天3晚交互行程地图"
  },
  "budget": {
    "unitSuffix": "宜必思2晚",
    "totalLabel": "双人核心合计（不含餐饮）",
    "noteHtml": "💡 补充说明与可选弹性项参考",
    "items": [
      { "label": "去程高铁", "amount": 776 },
      { "label": "酒店实付（待填）", "editable": true, "key": "hotel_main", "shortTag": "酒店", "placeholder": "填实付¥" }
    ]
  },
  "overview": {
    "kmBadge": "双城4天",
    "route": [[112.973697, 28.193059], [110.537966, 29.352196]],
    "pins": [
      { "id": "ov_d1", "day": "d1", "lat": 28.193059, "lng": 112.973697, "col": "#2f9cf4", "num": "D1", "title": "DAY 1 长沙夜游", "sub": "米微·坡子街·江阁" }
    ]
  },
  "pois": {
    "cs_miwei": { "id": "cs_miwei", "name": "长沙米微酒店(三兴街77号)", "short": "米微酒店", "lng": 112.973697, "lat": 28.193059 }
  },
  "days": [
    {
      "id": "d1",
      "label": "DAY 1",
      "shortDate": "01.01 周五",
      "city": "长沙",
      "color": "#2f9cf4",
      "kmLabel": "步行闭环 3.9km",
      "title": "当天主标题",
      "sub": "当天住宿与节奏摘要",
      "loopBackToFirst": true,
      "excludeFromDayMapUnlessActive": [],
      "riverPolyline": [[112.961, 28.225], [112.967, 28.188]],
      "stops": [
        {
          "sid": "d1_miwei",
          "poi": "cs_miwei",
          "extraPoi": null,
          "isHotel": true,
          "optional": false,
          "defaultSkipped": false,
          "cat": "住宿",
          "catCls": "cat-hotel",
          "time": "14:00 入住",
          "mapSub": "D1宿 · ¥268",
          "title": "长沙米微酒店（三兴街 77 号）",
          "desc": "实核描述与核心亮点",
          "tip": "避坑提醒",
          "copyRemark": "请安排远离电梯口、带真实外窗的安静禁烟房",
          "photo": "hotel_miwei.jpg",
          "links": [{ "label": "🚄 12306 查票", "url": "https://kyfw.12306.cn/..." }],
          "nextTransit": { "icon": "🚶", "text": "步行 242米 · 3分钟", "mode": "walk" }
        }
      ]
    }
  ],
  "notes": [
    {
      "title": "🏨 酒店避坑备注（一键复制）",
      "copyItems": [{ "name": "1/1 长沙米微", "text": "请安排远离电梯口、带真实外窗的安静禁烟房" }],
      "bullets": ["<strong>避坑提醒</strong>：详细说明"]
    }
  ],
  "checklist": [
    { "id": "k1", "g": "🎫 车票与预约", "text": "具体待办项" }
  ]
}
```

- `catCls` 可选值：`cat-hotel`（住宿）、`cat-play`（游玩）、`cat-food`（美食）、`cat-spa`（足疗/汤泉/清吧）、`cat-train`（火车/机票）、`cat-flex`（弹性待定）。
- `desc` **实话种草文案规范**：拒绝干瘪说明书式写法（如只写“非遗展馆，08:00–17:30 开放”），必须用 2–3 句写出**推门即见的视觉/体感画面、核心互动玩法与不可替代性**（真实可核查，不浮夸），把具体避坑与真实门槛留给 `tip` 字段。
- `nextTransit.mode` 可选值：`walk` / `car` / `bus`（对应高德两点导航模式）。
- 跨城转移日（如 D2 长沙→张家界）可将到达城市的酒店 `sid` 列入 `excludeFromDayMapUnlessActive`，避免当天街道级地图被 250km 跨城距离拉太远；用户点击该酒店卡片时自动切过去查看。

### Step 3：一键渲染双版 HTML（自动校验 Schema + 拷贝 Leaflet 与图片）
```bash
node ~/.gemini/config/plugins/travel-planner-cn/skills/cn-travel-handbook-html/scripts/render_handbook.mjs \
  --data <project-dir>/trip.json \
  --out <project-dir> \
  --panel <artifact-dir>/trip-decision-studio.html \
  --photos <source-photos-dir>
```
*(若无需重新同步图片目录，可省略 `--photos`。脚本会自动校验所有 POI 坐标合法性、唯一 `sid` 以及零敏感 Token/Key 泄露，校验不通过直接中断。)*

### Step 4：自动化静态 + 实机门禁验收（交付前必跑）
```bash
# 先按 ego-browser 技能要求运行 ego-browser skill（若尚未在当前上下文运行）
node ~/.gemini/config/plugins/travel-planner-cn/skills/cn-travel-handbook-html/scripts/verify_handbook.mjs \
  --html <project-dir>/index.html \
  --panel <artifact-dir>/trip-decision-studio.html \
  --browser
```
验收通过标准（输出 `"ok": true` 且退出码为 `0`）：
- **静态门禁**：所有内嵌 JS 通过 `node --check`、100% 本地图片及 Leaflet 存在、零 API Key / Token / 外部 CDN 泄露。
- **实机门禁（Desktop 1280×860 + Mobile 390×844）**：全部图片 `naturalWidth > 0`、所有日程视图图钉 **`overlaps: []`**、手机端无任何图钉被抽屉遮挡（**`hiddenBehindSheet: []`**）、抽屉把手按钮无裁切（**`grabClipped: false`**）、高德瓦片实载成功（`tiles > 0`），且测试完自动关闭临时端口与 `ego-browser` 任务空间。
