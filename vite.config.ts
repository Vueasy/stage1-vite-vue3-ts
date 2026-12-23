import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // 1. 配置路径别名：把 @ 映射到当前项目下的 src 目录
  resolve: {
    alias: {
      // import.meta.url 是当前配置文件的路径，拼出旁边的 ./src 并转成本地文件夹路径
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // 2. 配置本地开发跨域代理（为阶段 2 的 Python FastAPI 8000 端口提前铺路）
  server: {
    proxy: {
      // 凡是请求路径以 /api 开头的，都由 Vite 帮忙转发
      '/api': {
        target: 'http://localhost:8000', // 转发目标：后端地址
        changeOrigin: true,              // 修改请求头里的 Host，让后端以为是同源请求
        rewrite: (path) => path.replace(/^\/api/, ''), // 转发前去掉开头的 /api
      },
    },
  },
})