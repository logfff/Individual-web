# 镜 · NOTES ON BEING

一个关于自我认知的个人思想博客。纯静态站点，无构建步骤，无后端依赖。
由「博客主页」+「沉浸式专题页」两部分组成，暗色 + 暖金（`#d9bd72`）的编辑式设计。

---

## 一、这是什么

- **博客主页**（`index.html`）：引言、专题入口卡片、关于。
- **专题页**（`article/index.html`）：《我们是谁？》—— 6 章滚动叙事（序 / 意识 / 自我 / 他者 / 天赋与努力 / 终章），带粒子背景、视差、滚动淡入、背景音乐。
- 全静态：只有 HTML / CSS / JS / 一个 SVG 图标 / 一个 MP3。

---

## 二、目录结构

```
wangyi/
├── index.html              博客主页
├── favicon.svg             网站图标（暖金菱形 + 手写 M）
├── css/style.css           主页样式
├── js/main.js              主页脚本（滚动淡入）
├── posts/                  日常文章目录
│   └── README.md           文章命名/发布说明
├── article/                沉浸式专题页「我们是谁？」
│   ├── index.html          专题页本体（左上角 logo 可返回主页）
│   ├── audio.mp3           背景音乐（Luvsic && 夜，萤火虫和你）
│   ├── css/style.css       专题页样式
│   ├── js/main.js          专题页脚本（粒子/视差/进度/音乐）
│   └── images/             专题页图片资源（预留）
├── css/ js/ images/        主页的样式/脚本/图片（images 预留）
└── README.md               本文件
```

---

## 三、本地预览

项目就是静态文件，随便一个静态服务器都能起。在**站点根目录**（本 README 所在目录）执行
python -m http.server 8899
```

浏览器打开 `http://127.0.0.1:8899/`。

直接双击 `index.html` 也能看页面，但部分浏览器的模块/音频策略在 `file://` 下受限，建议走本地服务器。

---

## 四、怎么改内容

| 想改什么 | 改哪里 |
|---|---|
| 浏览器标签页标题 | `index.html` / `article/index.html` 第 8 行的 `<title>` |
| 主页导航文字（首页/专题/关于） | `index.html` 里 `.top-nav` 的 `<a>` |
| 专题卡片标题/简介 | `index.html` 里 `.feature-card` 的 `h2` / `p` |
| 专题各章文案 | `article/index.html` 里各 `.panel` 的 `h2` / `.body` |
| 主题配色 | 两个 `style.css` 顶部的 `:root` 变量（`--accent` 等） |
| 背景音乐 | 换掉 `article/audio.mp3`（保持同名）或改 `index.html` 里 `<audio src>` |
| 网站图标 | 换掉 `favicon.svg` |

**注意**：专题页要整体保留（`index.html` + `css/` + `js/` + `audio.mp3`），
不能只拷 `index.html`，否则样式、交互和音乐都会丢。

---

## 五、背景音乐的实现

浏览器禁止"未经用户交互的有声自动播放"，所以用了标准绕法：

1. `<head>` 里 `preload` + `fetchpriority="high"` 让音频优先下载；
2. `<audio autoplay loop>` 先尝试**有声**自动播放（常访问站点会放行，直接响）；
3. 若被拦（promise reject），退回**静音**播放，并在用户第一次点击/滚动/按键时取消静音；
4. 右下角 `SOUND` 按钮可手动播放/暂停。

改音乐逻辑看 `article/js/main.js` 的 "Background music" 段。

---

## 六、部署

静态站，传到任意静态托管即可。走过的是 Cloudflare Pages：

1. 把整个 `wangyi/` 目录打包成 zip（**文件平铺在 zip 根目录**，即 zip 里直接是 `index.html/css/js/article/...`，不要多套一层 `wangyi/`）；
2. Cloudflare Dashboard → Workers 和 Pages → 创建应用 → Upload your static files → 上传 zip；
3. 得到 `项目名.账号.workers.dev`，再到「域」tab 绑自定义域名（自动补 DNS + HTTPS）。

⚠️ zip 条目必须是**正斜杠**路径。Windows 的 `Compress-Archive` 会写成 `css\style.css` 反斜杠，
Linux 解压后当成单个文件名，导致 CSS/JS 全 404。用 .NET `ZipArchive.CreateEntry('css/style.css')`
显式建正斜杠条目，或先确认压缩包内路径再传。

---

## 七、设计约定

- 主题色：暖金 `--accent: #d9bd72`，深底 `#090c10`。
- 动画：`IntersectionObserver` 触发滚动淡入；`requestAnimationFrame` 节流滚动/粒子；
  尊重 `prefers-reduced-motion`（系统开了减少动态时全部关掉）。
- 粒子数上限 105，后台标签页暂停绘制，兼顾性能。
- 专题页左上角 logo 点击返回博客主页（`../index.html`）。

---

_纯静态、零依赖、可直接部署。_
