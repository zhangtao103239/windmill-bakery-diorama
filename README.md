<div align="center">

# 🏠 风车面包坊 · Windmill Bakery & Café

**一间会呼吸的 Three.js 微缩模型**

荷兰风车 × 半木结构面包坊 × 咖啡馆 × 池塘庭院 —— 全部由代码程序化建模，**零外部模型 / 零外部贴图**，打开即用。

![Three.js r160](https://img.shields.io/badge/Three.js-r160-111111?logo=three.js&logoColor=white)
![WebGL2](https://img.shields.io/badge/WebGL-2.0-4f8fa6)
![License MIT](https://img.shields.io/badge/license-MIT-f6ab52)
![Assets](https://img.shields.io/badge/external%20assets-0-5c8a47)

[🌐 在线体验](#-在线体验) · [✨ 亮点](#-亮点) · [🎮 操作](#-操作) · [🚀 本地运行](#-本地运行) · [🌏 国内访问](#-部署与国内访问建议)

![封面：白天的风车面包坊](docs/cover.jpg)

</div>

---

## 🌐 在线体验

| 线路 | 地址 | 说明 |
| --- | --- | --- |
| **GitHub Pages（当前线上版）** | https://zhangtao103239.github.io/windmill-bakery-diorama/ | 推送即自动部署；海外及部分国内网络可直接访问，国内速度视运营商而定 |
| 源仓库 | https://github.com/zhangtao103239/windmill-bakery-diorama | 欢迎 Star / Fork |
| 国内加速（推荐自行开启，2 分钟） | 见下方 [方案 A：腾讯云 EdgeOne Pages](#方案-a腾讯云-edgeone-pages最推荐约-2-分钟) | 用腾讯云 / 微信登录后一键导入本仓库，即可获得国内节点加速地址 |

> 💡 **为什么没有直接放 jsDelivr 链接？**
> jsDelivr 对 GitHub 仓库里的 `.html` 文件会 301 跳转到 `raw.githubusercontent.com`（以 `text/plain` 返回源码而非渲染页面），因此不能作为整站入口。国内访问最稳妥的方式仍是 EdgeOne Pages / Cloudflare Pages 这类静态托管（都免费，且能直接拉取本仓库并自动部署）。

---

## ✨ 亮点

**🏗️ 微缩场景（约 200 个合并网格 + 1100+ 实例化植物）**

- **风车**：独立八边形塔身（砖砌下段 + 灰泥上段，八面都有拱窗，其中几面带绿色百叶与花箱）、木制环形观景台 + 栏杆 + 斜撑 + 木梯、石板瓦锥顶 + 铜制塔尖 + 随风转动的风向标；**四片带网格木架与帆布的风车叶片会持续旋转**
- **面包坊 / 咖啡馆**：半木结构墙体（真实凸出的木梁）、赤陶瓦双坡屋顶 + 屋脊 + 封檐板、砖砌烟囱（冒烟）、拱形门 + 扇形亮窗、橱窗（手绘暖光内景：吊灯、货架、法棍、可颂剪影）、红白条纹遮阳棚 + 扇贝形垂边、山墙圆窗、侧窗 + 绿色百叶 + 花箱、会轻轻摇晃的挂招牌（可颂图标）、壁灯、攀墙常春藤、门口陶盆植物
- **砖砌烤炉耳房**：贴在面包坊左墙的小砖房，带拱形炉口火光、面包搁架、柴火堆与小烟囱；**风车独立站在左侧**，与面包坊之间留出窄巷和草地，观景台木梯落在风车左前方，互不穿插
- **庭院**：石板广场、A 字形粉笔菜单板、两组咖啡桌椅（杯碟、可颂、花瓶）、红白条纹遮阳伞、两盏路灯、三串悬挂灯泡、彩旗、长椅 + 会摇尾巴的橘猫、木箱、白色尖桩栅栏
- **池塘**：破土而出的真实凹陷水面（地形带孔洞挤出）、自定义 GLSL 水波纹 + 高光 + 岸边浪花、石头驳岸、芦苇与香蒲、睡莲与粉色荷花、木栈桥、绕圈游动的白鸭
- **自然与天空**：6 棵会轻微摇曳的树（阔叶树 + 松树）、灌木、蘑菇、石头、约 200 个实例化草丛 + 上千朵实例化小花、4 只盘旋的小鸟、3 只蝴蝶、漂浮的云层、远处的热气球、夜晚的萤火虫与星空

**🌗 三种氛围一键平滑切换**

- ☀️ **白天** — 通透蓝天、暖阳与长影
- 🌇 **黄昏** — 金橙渐变天空、低角度暖光、灯笼与窗灯渐亮、太阳落在画面左侧
- 🌙 **夜晚** — 深蓝夜空 + 月亮 + 900 颗星星 + 萤火虫，所有窗户、壁灯、路灯、串灯、烤炉与热气球燃烧器一起亮起，配合 Bloom 辉光

**🎞️ 为「微缩模型」定制的后处理**

- 带 4× MSAA 的 HDR 渲染目标 → `UnrealBloomPass`（窗灯 / 灯泡辉光）→ **自定义移轴景深 Shader**（景深带内清晰、上下边缘与左右两侧柔和虚化）→ `OutputPass`（ACES 色调映射 + sRGB）
-  vignette、饱和度与暖色调微调；移轴效果可一键开关

**🖨️ 可 3D 打印（A1 mini）** — 见下方[打印套件章节](#️-3d-打印套件bambu-lab-a1-mini--单色)：JSCAD 布尔 CSG 重建、16 个 STL / 20 件、免支撑、三盘 3MF、附装配与涂装指南

**⚡ 为真实 GPU 优化的渲染管线**

- 使用 `WebGLRenderer({ powerPreference: 'high-performance' })`，默认走硬件加速 WebGL2
- 静态几何按材质 **合并成整块网格**（`Kit` 批量合并），整场景仅约 200 个 Mesh
- 草丛、花朵使用 `InstancedMesh`；重复的小物件（叶片格栅、栅栏、彩旗、灯泡、花瓣）全部合并
- 只有 **1 盏投影方向光**（阴影相机紧贴场景、2048 贴图），夜间 4 盏小范围点光源
- Bloom 在低分辨率 mip 链上完成；DPR 上限 1.75；**帧率自适应**：帧时间变长时自动降低渲染分辨率（最低 0.7×），恢复后再逐步升回
- 所有贴图均为 Canvas 程序化生成（砖、瓦、石板、灰泥、木板、草地、土壤、条纹布、窗景、菜单、招牌、铜牌……）

**🧩 其它细节**

- 首次进入有 3.6 秒的镜头推进动画；自动旋转默认开启（可通过按钮 / 空格暂停），拖拽即可接管
- 键盘快捷键：`1` 白天 / `2` 黄昏 / `3` 夜晚、`空格` 自动旋转、`T` 移轴、`R` 复位视角、`H` 隐藏界面
- 「存图」按钮直接把当前画面导出为 PNG（高分辨率）
- 响应式 UI：桌面 / 平板 / 手机竖屏自适应，竖屏自动拉远镜头以完整容纳微缩底座
- 左下角实时显示显卡型号（如 `Mali-G76`）、FPS 与当前渲染缩放

---

## 🖼️ 效果截图

| ☀️ 白天 | 🌇 黄昏 | 🌙 夜晚 |
| --- | --- | --- |
| ![白天](docs/day.jpg) | ![黄昏](docs/sunset.jpg) | ![夜晚](docs/night.jpg) |

> 截图由无头 Chromium（SwiftShader 软件渲染）自动生成，仅用于验证与展示；**实际浏览时由你的 GPU 硬件加速渲染**，左下角状态栏会显示真实显卡型号（如 `Mali-G76 · 60 FPS`）。

---

## 🖨️ 3D 打印套件（Bambu Lab A1 mini · 单色）

同一套场景还重做成了一份**单色 FDM 打印套件**：用 **JSCAD v2 真实布尔 CSG** 建模（凹入的窗与拱门、真实池塘凹槽、每个零件都是水密实体），共 **16 个 STL / 20 件**，底座 162 × 162 mm，全部**免支撑**，分 3 盘并附排好盘的 3MF。打印后自己涂装即可。

[![打印套件装配预览（涂装示意）](docs/print-preview.jpg)](print/README.md)

- **单件 STL**：[`print/stl/`](print/stl/)（`01_base.stl` … `16_parasol.stl`）
- **排好盘的 3MF**：[`plate1_base.3mf`](print/plate1_base.3mf)、[`plate2_windmill_cafe.3mf`](print/plate2_windmill_cafe.3mf)、[`plate3_garden.3mf`](print/plate3_garden.3mf)
- **在线预览**（涂装示意色 / 单色 PLA 切换）：[`print/preview.html`](print/preview.html)（启动本地服务后访问 `http://localhost:8130/print/preview.html`）
- **清单数据**：[`print/kit.json`](print/kit.json)（每件尺寸、体积、三角面数）
- **打印参数 / 装配步骤 / 涂装色卡**：[`print/README.md`](print/README.md)
- **重新生成**：`cd tools/print-kit && npm install && node build.mjs`（约 16 秒；JSCAD 源码 [`tools/print-kit/model.mjs`](tools/print-kit/model.mjs)）

| 盘 | 3MF | 内容 | 占床 |
| --- | --- | --- | --- |
| 1 | `plate1_base.3mf` | 底座（含池塘、围栏、灌木、石岸） | 180 × 170 mm |
| 2 | `plate2_windmill_cafe.3mf` | 塔身、观景台、顶帽、轴销、叶片、咖啡馆、屋面板 ×2、脊瓦、烟囱、烤炉 | 180 × 126 mm |
| 3 | `plate3_garden.3mf` | 松树 ×2、圆树 ×3、木梯、圆桌、遮阳伞 | 180 × 39 mm |

> 建议：0.4 喷嘴 / 0.16–0.20 mm 层高 / 3 圈壁 / 10–15% 闪电或螺旋填充 / 全部免支撑；总耗材约 170–220 g，约 8–12 小时。打印版为可打印性做了加粗与造型简化（圆树改水滴形免支撑、去掉了草丛小花等微细节），详见 [`print/README.md`](print/README.md)。

---

## 🎮 操作

| 操作 | 效果 |
| --- | --- |
| 鼠标左键拖拽 / 单指拖动 | 环绕视角（已限制俯仰角，不会钻到地底） |
| 滚轮 / 双指捏合 | 缩放（9 ~ 70 距离） |
| 底部工具栏 | 白天 / 黄昏 / 夜晚、自动旋转、移轴、复位、存图 |
| `1` `2` `3` | 切换白天 / 黄昏 / 夜晚 |
| `空格` | 开关自动旋转 |
| `T` | 开关移轴虚化 |
| `R` | 平滑复位到默认视角 |
| `H` | 隐藏 / 显示所有界面元素 |

---

## 🚀 本地运行

ES Module 无法通过 `file://` 直接打开，需要任意静态文件服务器：

```bash
# 方式一：一键脚本
./serve.sh            # 默认 http://localhost:8130
./serve.sh 8080       # 自定义端口

# 方式二：Python
python3 -m http.server 8130

# 方式三：Node
npx serve -l 8130 .
```

打开 `http://localhost:8130/` 即可。

> 不需要 `npm install`，不需要构建步骤；Three.js r160 已放在 `vendor/` 目录中，完全离线可用。
> 调试参数：在地址后加 `?fixed` 可关闭帧率自适应（固定 DPR，便于截图）。

---

## 🧱 技术实现 & 目录结构

```text
miniature-diorama/
├── index.html            # 页面 + 全部 UI 样式（标题、工具栏、加载动画）
├── serve.sh              # 本地预览脚本
├── js/
│   ├── main.js           # 渲染器、世界装配、相机动画、UI 交互、帧率自适应
│   ├── util.js           # 随机数、Canvas 工具、几何合并 Kit、形状辅助
│   ├── textures.js       # 全部程序化 Canvas 贴图 + 共享 PBR 材质
│   ├── ground.js         # 木底座 + 铜牌、带池塘孔洞的地形、石板广场、水面 Shader、驳岸石
│   ├── windmill.js       # 八边形风车、观景台、锥顶、旋转风车叶片、拱窗/门
│   ├── cafe.js           # 半木结构面包坊、屋顶、烟囱、橱窗内景、遮阳棚、挂招牌、砖砌烤炉
│   ├── props.js          # 桌椅、遮阳伞、路灯、串灯、彩旗、菜单板、长椅、猫、栅栏、栈桥、木箱
│   ├── nature.js         # 树木、灌木、实例化花草、池塘生物、烟、云、鸟、蝴蝶、萤火虫、热气球
│   ├── sky.js            # 天空穹顶 Shader、太阳/月亮、星空、灯光与三套氛围预设及平滑过渡
│   └── post.js           # 后处理链：MSAA HDR → Bloom → 移轴/调色 Shader → ACES 输出
├── vendor/               # Three.js r160（three.module.js + 用到的 addons，MIT）
├── print/                # 3D 打印套件：stl/、三盘 3MF、preview.html、kit.json、README.md
├── tools/print-kit/      # JSCAD 参数化 CSG 打印模型源码 + 构建脚本（npm install && node build.mjs）
├── docs/                 # README 截图（含打印套件预览图）
└── LICENSE               # MIT
```

**关键实现点**

- **零外部资源**：砖墙、瓦片、石板路、木纹、草地、土壤、条纹棚布、窗内暖光、粉笔菜单、招牌、铜牌全部用 Canvas 2D 在启动时绘制，并配合 `repeat` 平铺；树叶 / 石头 / 云朵用“位置哈希抖动 + 重算法线”获得自然的手工感
- **`Kit` 几何批处理**：同一材质的所有部件 `applyMatrix4` 后 `mergeGeometries` 成一个 Mesh，例如风车的 4 片叶片（56 个小木块 + 帆布）只占 3 个 draw call
- **移轴景深**：14 点黄金角螺旋采样，按屏幕纵坐标确定清晰带（`uBand`）并向上下 / 左右逐渐增大模糊半径，在同一个 Shader 里完成虚化 + 饱和度 + 暖色 + 暗角
- **水面**：顶点着色器传世界坐标，片元里叠加两组正弦波、两层值噪声、流光条纹、闪烁星点与岸边泡沫环，并随「白天/黄昏/夜晚」切换色调
- **光照过渡**：`sky.js` 把三套预设展开成 13 个颜色 + 14 个数值 + 2 个方向向量，每帧以指数平滑逼近目标；同步驱动天空、平行光、半球光、雾、发光材质强度、点光源、水面、云、星星、萤火虫、Bloom 与曝光
- **镜面 / 自发光**：所有窗、灯、灯泡共用 `glowK` 系数，最终 `emissiveIntensity = 场景亮度 × glowK`，一套参数统一控制白天微亮、黄昏渐亮、夜晚大亮

---

## ⚡ 性能说明

| 项目 | 数值（默认视角） |
| --- | --- |
| 场景 Mesh 数 | ≈ 200（含各个合并批次） |
| 实例化数量 | ≈ 1100（草丛 + 花朵） |
| Shader 程序 | ≈ 24 |
| 贴图 | ≈ 50 张 Canvas 生成贴图（小尺寸为主） |
| 投影光源 | 1 盏方向光，2048 阴影贴图，紧凑视锥（±12.5） |
| 点光源 | 4 盏（`decay = 1.8`，小范围），白天强度为 0 |
| 后处理 | 4× MSAA 半浮点 RT + Bloom + 移轴 + Output |

- 如果设备较弱或帧率不足，页面会每 1.6 秒统计一次平均帧时间，**自动下调渲染分辨率**（1.75 → 0.7），无需手动设置
- 若浏览器未开启硬件加速（例如远程桌面 / 虚拟机 / 无头环境），状态栏会显示 `SwiftShader (software)` 或类似字样
- 在 Linux 上如果 Chromium 默认掉进软件渲染，可用 `chromium --use-gl=egl --ignore-gpu-blocklist --enable-gpu-rasterization` 强制启用 GPU

---

## 🌏 部署与国内访问建议

本项目是**纯静态站点**（HTML + JS + 本地 vendor），任何静态托管都可以直接部署，无需构建命令、无需环境变量；发布目录 = 仓库根目录。

| 方案 | 国内访问 | 额外要求 | 说明 |
| --- | --- | --- | --- |
| **腾讯云 EdgeOne Pages** ⭐ 推荐 | ⭐⭐⭐⭐⭐ | 腾讯云 / 微信登录（个人免费） | 国内节点加速、免费额度充足、自带 `*.edgeone.app` 域名；可直接拉取 GitHub 仓库自动部署，**无需备案** |
| **Cloudflare Pages** | ⭐⭐⭐ | Cloudflare 账号（免费） | 连接 GitHub 仓库一键部署，`*.pages.dev` 多数国内网络可访问，偶有波动 |
| **GitHub Pages**（已开启） | ⭐⭐ | 已配置完成 | 免费自动部署；国内部分网络较慢或不稳定，适合作为源站 |
| 阿里云 OSS / 腾讯云 COS + CDN | ⭐⭐⭐⭐⭐ | 账号 + 自定义域名需 ICP 备案 | 稳定性最好，但配置成本较高 |
| Vercel / Netlify | ⭐ | 账号 | `*.vercel.app` 在国内基本不可用，不推荐作为主线路 |
| Gitee Pages | ⭐⭐⭐⭐ | 实名认证 + 平台审核 | 免费版限制较多、需人工审核，仅作备选 |

### 方案 A：腾讯云 EdgeOne Pages（最推荐，约 2 分钟）

1. 打开 [EdgeOne Pages 控制台](https://edgeone.cloud.tencent.com/pages)，用微信 / 腾讯云账号登录
2. 选择 **「从 Git 仓库导入」** → 授权 GitHub → 选择 `zhangtao103239/windmill-bakery-diorama`
3. 框架预设选 **「静态站点 / 无框架（None）」**，构建命令留空，输出目录填 `.`（根目录）
4. 点击部署，约 30 秒后获得一个 `https://xxx.edgeone.app` 的国内加速地址；之后每次 `git push` 会自动重新部署
   - 不想连 GitHub 也可以选「直接上传」，把整个 `miniature-diorama` 文件夹拖进去即可

### 方案 B：Cloudflare Pages

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → Workers & Pages → Create → Pages → Connect to Git
2. 选择本仓库；Framework preset = `None`，Build command 留空，Build output directory = `/`
3. 保存并部署，得到 `https://windmill-bakery-diorama.pages.dev`（可以在项目里绑定自己的域名）

### 方案 C：GitHub Pages（已为你配置好）

- 仓库 `Settings → Pages` 中已设置 `Source: Deploy from a branch → main / (root)`，每次推送到 `main` 会自动重新构建
- 地址：https://zhangtao103239.github.io/windmill-bakery-diorama/
- 若想用自定义域名：在 Pages 设置里填 `Custom domain`，并在域名 DNS 里加一条 `CNAME → zhangtao103239.github.io`（建议套 Cloudflare 代理以改善国内访问）

### 方案 D：本地 / 自建服务器

```bash
git clone https://github.com/zhangtao103239/windmill-bakery-diorama.git
cd windmill-bakery-diorama
./serve.sh 8080        # 或 python3 -m http.server 8080
```

放到任何 Nginx / Caddy 静态目录也可以直接跑，注意 `.js` 需返回 `application/javascript`（默认即是）。

---

## 🩺 常见问题

- **打开是空白 / 一直停在加载动画？** 请确认浏览器支持 WebGL2 且开启了硬件加速；在 `chrome://gpu` / `about:support` 中查看。左下角状态栏若显示 `SwiftShader` 说明当前是软件渲染，帧率会很低但画面依然正确。
- **双击 `index.html` 打不开？** 因为使用了 ES Module + importmap，浏览器禁止 `file://` 跨源加载，请用 `./serve.sh` 或任意静态服务器访问。
- **画面偏糊？** 那是「移轴」景深效果（微缩模型的标志性视觉），点底部「移轴」按钮或按 `T` 可关闭。
- **帧率低？** 页面会自动降低渲染分辨率（左下方显示 `1.00× → 0.80×` 等）；也可以关闭移轴、缩小窗口，或更新显卡驱动以获得完整 GPU 加速。
- **想要更晚/更早的光线？** 在浏览器控制台里可以直接调 `__diorama.setPreset('night')`、`__diorama.ctx` 等调试句柄做实验。

---

## 📄 License

[MIT](./LICENSE) © 2026 Zhang Tao

Three.js 以 MIT 协议发布于 `vendor/` 目录（r160）。场景中的所有模型、贴图、Shader、UI 均为本仓库原创代码，可自由学习、修改与二次创作。
