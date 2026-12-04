import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite 설정 — React 플러그인 사용
// - base: GitHub Pages는 https://<아이디>.github.io/global-edu/ 처럼 저장소 이름 아래에서 열리므로
//   빌드·미리보기(vite preview)에서만 주소 앞부분을 '/global-edu/'로 맞춘다 (개발 서버는 그대로 '/')
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/global-edu/' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    open: true, // 개발 서버 실행 시 브라우저 자동 열기
  },
}))
