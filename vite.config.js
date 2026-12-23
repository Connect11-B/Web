import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const { VITE_API_BASE_URL } = loadEnv(mode, process.cwd(), 'VITE_')
  const target = URL.canParse(VITE_API_BASE_URL) ? new URL(VITE_API_BASE_URL).origin : null

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // 개발 중에도 로그인과 세션 갱신 쿠키를 같은 출처에서 처리한다.
      proxy: target ? {
        '/api/v1/': {
          target,
          changeOrigin: true,
          cookieDomainRewrite: '',
        },
      } : {},
    },
  }
})
