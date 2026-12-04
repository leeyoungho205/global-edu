// public 폴더 파일의 실제 주소를 만든다.
// - 개발 서버: "/models/eiffel.glb"
// - GitHub Pages: "/global-edu/models/eiffel.glb" (저장소 이름이 주소 앞에 붙음)
// vite.config.js의 base 값이 import.meta.env.BASE_URL로 들어온다.
export const asset = (path) => import.meta.env.BASE_URL + path.replace(/^\//, '')
