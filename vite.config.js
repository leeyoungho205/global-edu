import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite 설정 — React 플러그인 사용
// - base: 사이트 주소의 앞부분
//   · Cloudflare Pages(global-edu-crz.pages.dev)와 개발 서버는 '/' (기본값)
//   · GitHub Pages는 저장소 이름 아래(…github.io/global-edu/)에서 열리므로
//     배포 워크플로에서 BASE_PATH=/global-edu/ 를 넣어 빌드한다
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
  server: {
    port: 5173,
    open: true, // 개발 서버 실행 시 브라우저 자동 열기
  },
})
