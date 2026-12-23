# 阶段 1 · Step 1.1 学习笔记：Vite + Vue 3 + TS 工程化核心配置

> **记录日期**：2026-12-23
> **练习目录**：`D:\claude code\my plan\stage01\02-vite-vue3-ts`
> **工具版本**：`Vite v8.4.5` + `Vue 3.5` + `TypeScript 6.0` + `pnpm 12.30.1`

---

## 一、Vite vs Vue 2 时代 Webpack（大白话对比）

| 对比维度 | Vue 2 时代（Webpack / Vue CLI） | Vue 3 时代（Vite） |
| :--- | :--- | :--- |
| **本地启动原理** | 先把全项目代码打包成大 bundle，再启动服务（项目越大等越久） | 利用浏览器原生 `<script type="module">`，**按需编译**（打开哪页才临时编译哪页），毫秒级启动 |
| **`index.html` 位置** | 藏在 `public/index.html` 中，由打包器注入 `<script>` | 放在**项目最外层根目录**，作为总入口显式引用 `<script type="module" src="/src/main.ts">` |
| **启动命令** | `npm run serve` | `pnpm dev` |
| **环境变量前缀与读取** | `VUE_APP_XXX` / `process.env.VUE_APP_XXX` | **`VITE_XXX`** / **`import.meta.env.VITE_XXX`** |
| **生产打包** | `npm run build` | `pnpm build`（先跑 `vue-tsc -b` 做 TS 类型检查，通过后再 `vite build` 出 `dist`） |

---

## 二、本节高频命令行逐词拆解

| 命令 | 逐词拆解 | 干嘛用的 |
| :--- | :--- | :--- |
| **`pnpm create vite <项目名> --template vue-ts`** | `create vite` = 调用 Vite 脚手架生成器；`--template vue-ts` = 指定 Vue 3 + TS 模板 | 一键生成标准的 Vue 3 + TypeScript 项目骨架（替代以前的 `vue create`）。 |
| **`pnpm install`** | `install` = 安装账本里的全部依赖 | 刚建完项目或拉取代码后，把 `package.json` 里的包下载到 `node_modules`。 |
| **`pnpm dev`** | 执行 `scripts.dev`（即 `vite`） | 启动本地热更新开发服务器（默认 `http://localhost:5173/`）。 |
| **`pnpm build`** | 执行 `scripts.build`（`vue-tsc -b && vite build`） | ① 先用 `vue-tsc` 检查全项目 `.vue/.ts` 类型错误；② 全部通过后打包生成可部署上线的 `dist` 静态文件。 |
| **`pnpm preview`** | 执行 `scripts.preview`（即 `vite preview`） | 在本地起一个轻量服务，用来预览刚打出来的 `dist` 线上产物效果。 |

---

## 三、现代前端工程“三大核心配置”

### 1. 路径别名 `@` → `src`（TS 项目必须配 2 处，缺一不可！）

**痛点**：告别 `../../../components/A.vue` 这种容易数错的相对路径，统一写 `@/components/A.vue`。

* **第 1 处：`vite.config.ts`**（给 **Vite 运行和打包** 看）
  ```ts
  import { fileURLToPath, URL } from 'node:url'
  import { defineConfig } from 'vite'
  import vue from '@vitejs/plugin-vue'

  export default defineConfig({
    plugins: [vue()],
    resolve: {
      alias: {
        // import.meta.url 是当前配置文件路径，拼出旁边的 ./src 并转为本地路径
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  })
  ```
* **第 2 处：`tsconfig.app.json`**（给 **VS Code 编辑器提示** 和 **`vue-tsc` 类型检查** 看）
  ```json
  {
    "compilerOptions": {
      "paths": {
        "@/*": ["./src/*"]
      }
    }
  }
  ```
  > ⚠️ **踩坑提醒**：如果只配了 `vite.config.ts` 没配 `tsconfig.app.json`，`pnpm dev` 可能能跑，但编辑器会标红线、且执行 `pnpm build` 时 `vue-tsc` 会直接报错拦截！

---

### 2. 环境变量 `.env` 与 `.env.local`

**痛点**：开发、测试、线上环境的接口地址/应用标题/密钥不同，不能写死在代码里。

* **文件职责与优先级**：
  * **`.env`**：所有环境通用的默认配置（可提交 Git）。
  * **`.env.local`**：本机私有配置/密钥，**优先级高于 `.env`（会覆盖同名变量）**，已被 `.gitignore` 里的 `*.local` 默认忽略，**绝不提交到 Git**。
* **Vite 两条安全铁律**：
  1. 只有以 **`VITE_`** 开头的变量才会注入前端代码；没加前缀的变量（如 `SECRET_KEY`）在浏览器中读出来是 `undefined`，防止敏感密钥误泄漏给前端。
  2. 代码中统一用 **`import.meta.env.VITE_XXX`** 读取。

---

### 3. 本地开发跨域代理 `server.proxy`

**痛点**：前端开发服务在 `http://localhost:5173`，后端（如后续 Python FastAPI）在 `http://localhost:8000`，端口不同触发浏览器 CORS 跨域拦截。

```ts
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:8000',           // 后端真实地址
      changeOrigin: true,                        // 改写请求头 Host，避免后端校验 Host 拒收
      rewrite: (path) => path.replace(/^\/api/, ''), // 发给后端前剥掉前缀 /api
    },
  },
}
```
* **转发流程**：浏览器请求 `/api/chat`（同源不跨域） → Vite 本地服务器接住并把前缀 `/api` 去掉 → 转发给 `http://localhost:8000/chat` → 拿到响应再还给浏览器。

---

## 四、高频面试考点整理

### Q1：为什么 Vite 开发环境启动比 Webpack 快那么多？
* **核心回答**：Webpack 启动前必须把整个项目的模块依赖全量分析并打包成一个或多个 bundle，项目越大冷启动越慢；而 Vite 直接利用现代浏览器原生支持的 **ES Modules**（`<script type="module">`），启动时只做极少量的第三方依赖预构建，业务代码采用**按需编译**（浏览器请求哪个模块才临时编译哪个），所以冷启动几乎是秒开，热更新速度也不随项目体积变大而明显变慢。

### Q2：Vite 里的环境变量为什么必须以 `VITE_` 开头？`.env` 和 `.env.local` 有什么区别？
* **核心回答**：
  * 加 `VITE_` 前缀是 Vite 的**安全白名单机制**——前端打包产物里的代码所有人都能在浏览器 F12 里看到，如果不做前缀隔离，很容易把数据库密码、服务器私有 Key 误打包进前端导致泄漏。
  * `.env` 存所有环境通用的非敏感默认配置，需要提交到 Git 供团队共享；`.env.local` 存开发者个人本机配置或临时覆盖项，优先级更高，并且会被 `.gitignore` 忽略、严禁提交。

### Q3：`vite.config.ts` 里配的 `server.proxy` 打包上线后还能解决跨域吗？线上怎么解决？
* **核心回答**：**不能！** `server.proxy` 依赖的是 Vite 的本地开发服务器（Node 进程），只在 `pnpm dev` 本地开发时生效。执行 `pnpm build` 后生成的 `dist` 只是纯静态的 HTML/CSS/JS 文件，线上并没有 Vite 服务器在运行。
* **线上标准解法（2 种）**：
  1. **Nginx 反向代理（最常用）**：线上由 Nginx 托管 `dist` 静态文件，同时把 `/api/` 请求反向代理到后端真实地址（如 FastAPI 的 `8000` 端口），让浏览器始终访问同源域名；
  2. **后端配置 CORS**：后端响应头明确放行指定前端域名的 `Access-Control-Allow-Origin`（但需严格限制允许的域名，生产环境不建议随意配 `*`）。
