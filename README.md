# 我们去过的地方 · Travel Star Map

一个 React + Cloudflare Worker + MongoDB 的旅行记忆星图。主界面以星空地图展示已去过的站点，每个站点支持标题、地点、日期、描述和 1–10 张照片，并支持批量上传和增删改查。

## 本地运行

需要 Node.js 20.19+，推荐使用项目的 Node.js 22 配置。本机使用 nvm 时先执行 `nvm use`（如果尚未安装该版本，先执行 `nvm install`）。

```bash
cp .dev.vars.example .dev.vars
# 编辑 .dev.vars，填入可访问的 MongoDB 连接字符串
npm install
npm run dev
```

打开 `http://localhost:5173`。`npm run dev` 会同时启动前端和 Worker API；请确保 5173 和 8787 端口没有被其他进程占用。所有站点的读取、新增、修改和删除都通过 API 访问 MongoDB，不使用浏览器本地数据。

也可以分别运行前端和 Worker API：

```bash
npm run worker:dev
# 在另一个终端运行：
npm run dev:client
```

Vite 已配置 `/api` 代理到 `http://localhost:8787`。

## 背景音乐

顶部音乐控件提供 5 个云端歌曲位置。选择一个位置后，上传音频即可保存或替换；也可以播放、暂停、切换和删除，播放结束后会按位置顺序循环。单个文件最大 10 MB，实际可播放的格式取决于浏览器。上传并使用有权使用的音频文件。

音乐通过 `/api/music` 和 `/api/music/:slot` 存在 MongoDB 的 `music` 集合，音频通过 `/api/music/:slot/audio` 读取。与站点 API 一样，目前没有登录或权限控制，有访问权限的用户均可更改音乐；请只在可信环境中使用。旧版本保存在浏览器中的音乐不会自动上传。

## MongoDB Atlas 配置

复制 `.dev.vars.example` 为 `.dev.vars`：

```dotenv
MONGODB_URI=mongodb+srv://你的用户名:你的密码@你的集群.mongodb.net/travel-star-map?retryWrites=true&w=majority
```

不要直接使用 `cluster.mongodb.net` 这个示例域名；请在 MongoDB Atlas 的 Connect → Drivers 页面复制真实连接字符串，并替换用户名、密码和集群域名，确保数据库用户和网络访问权限已配置。本地开发也可以使用本机 MongoDB 地址，此时数据保存在本机数据库，而不是远程云端。未配置有效地址时，页面会显示 MongoDB 连接错误。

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
npm run dev          # 同时启动 React 和 Worker API
npm run dev:client   # 仅启动 React
npm run build        # 类型检查 + 生产构建
npm run preview      # 预览生产构建
npm run worker:dev   # 本地 Cloudflare Worker
npm run deploy       # 构建并部署 Workers
```

## 星图素材与交互

- 地球支持左右拖动、暂停和重置视角。星点代表旅行记忆，沿球面分布，不是目的地的实际经纬度。
- `src/assets/earth.webp` 为调色、合成后的地球纹理。夜间灯光基于 NASA Earth Observatory 的 Black Marble（[纹理来源](https://github.com/vasturiano/three-globe/blob/master/example/img/earth-night.jpg)），叠加了 [地形纹理](https://github.com/turban/webgl-earth/blob/master/images/elev_bump_4k.jpg) 和 [Natural Earth 陆地数据](https://www.naturalearthdata.com/)。星空和山湖背景为本地程序绘制的静态素材。运行时不依赖地图服务。
