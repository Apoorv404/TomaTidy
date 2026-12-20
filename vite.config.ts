import { readFileSync } from 'node:fs'
import { defineConfig, type Connect } from 'vite'
import react from '@vitejs/plugin-react'

// Mirror Pages for browser navigations after Vite has resolved static files and /index.html.
function missingPage(file: string) {
  return ({ middlewares }: { middlewares: Connect.Server }) =>
    () => {
      middlewares.use((req, res, next) => {
        if (
          req.method !== 'GET' ||
          !req.headers.accept?.includes('text/html') ||
          req.url?.split('?')[0] === '/index.html'
        ) {
          return next()
        }
        const html = readFileSync(file)
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(html)
      })
    }
}

export default defineConfig({
  base: './',
  appType: 'mpa',
  plugins: [
    react(),
    {
      name: 'pages-404',
      configureServer: missingPage('public/404.html'),
      configurePreviewServer: missingPage('dist/404.html'),
    },
  ],
})
