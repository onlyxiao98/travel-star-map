# 我们去过的地方 · Travel Star Map

一个 React + Cloudflare Worker + MongoDB 的旅行记忆星图。主界面以星空地图展示已去过的站点，每个站点支持标题、地点、日期、描述和 6–9 张照片，并支持增删改查。

## 本地运行

需要 Node.js 20.19+。项目已按 Node.js 20+ 配置，不再兼容 Node.js 16。

```bash
npm install
npm run dev
```

打开 `http://localhost:5173`。没有配置 MongoDB 时，应用会自动使用浏览器 `localStorage`，内置 3 个演示站点，可以直接体验所有页面和 CRUD 操作。

如果要运行 Worker API：

```bash
cp .dev.vars.example .dev.vars
# 编辑 .dev.vars，填入 MongoDB Atlas 连接字符串
npm run worker:dev
```

Vite 已配置 `/api` 代理到 `http://localhost:8787`。

## MongoDB Atlas 配置

复制 `.dev.vars.example` 为 `.dev.vars`：

```dotenv
MONGODB_URI=你的_MongoDB_Atlas_连接字符串
```

Worker 使用数据库 `travel-star-map` 和集合 `sites`。照片当前以 URL 或浏览器 Data URL 保存；生产环境建议把图片放到 Cloudflare R2，再把 R2 对象 URL 保存到 `photos` 数组。

## 部署到 Cloudflare Workers

先登录 Cloudflare：

```bash
npx wrangler login
```

设置生产密钥（不会写进代码）：

```bash
npx wrangler secret put MONGODB_URI --name travel-star-map
```

然后构建并部署：

```bash
npm run deploy
```

`wrangler.toml` 已将 `dist` 作为静态资源目录，同时把 `/api/*` 路由交给 Worker。部署完成后，Cloudflare 会输出访问地址。

如果命令出现 `fetch failed` 或 `ECONNRESET`，这是本机到 Cloudflare API 的网络连接中断。先确认登录状态，再重试：

```bash
npx wrangler whoami
npx wrangler secret put MONGODB_URI --name travel-star-map
npm run deploy
```

也可以关闭 Wrangler 遥测后重试：

```bash
WRANGLER_SEND_METRICS=false npx wrangler secret put MONGODB_URI --name travel-star-map
WRANGLER_SEND_METRICS=false npm run deploy
```

如果仍然失败，使用 Cloudflare Dashboard：Workers & Pages → `travel-star-map` → Settings → Variables and Secrets → Add → Secret，名称填写 `MONGODB_URI`，再在终端运行 `npm run deploy`。

## 主要命令

```bash
npm run dev          # React 本地开发
npm run build        # 类型检查 + 生产构建
npm run preview      # 预览生产构建
npm run worker:dev   # 本地 Cloudflare Worker
npm run deploy       # 构建并部署 Workers
```
