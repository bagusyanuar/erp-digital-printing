import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import tsconfigPaths from 'vite-tsconfig-paths'
import path from 'path'
import fs from 'fs'

/**
 * Dev only: meniru `location /branding/` di shared-nginx.
 * /branding/<file> dilayani dari .dev-branding/<VITE_DEV_BRANDING_TENANT>/<file>,
 * fallback ke .dev-branding/_default/<file>, selain itu 404.
 * Folder .dev-branding/ tidak masuk git. Sengaja tidak memakai public/ karena isinya ikut ke build produksi.
 */
function devBranding(tenant: string | undefined): Plugin {
  const root = path.resolve(__dirname, '.dev-branding')
  const types: Record<string, string> = {
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
  }
  return {
    name: 'dev-branding',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/branding', (req, res) => {
        const file = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\/+/, '')
        // Hanya nama file sederhana, tanpa sub-folder / "..".
        const dirs = [tenant, '_default'].filter((d): d is string => !!d && /^[a-z0-9-]+$|^_default$/.test(d))
        const found = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(file)
          ? dirs.map((d) => path.join(root, d, file)).find((f) => fs.existsSync(f))
          : undefined
        if (!found) {
          res.statusCode = 404
          res.end('not found')
          return
        }
        res.setHeader('Content-Type', types[path.extname(found)] ?? 'application/octet-stream')
        res.setHeader('Cache-Control', 'no-cache')
        fs.createReadStream(found).pipe(res)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const devProxyTarget = env.VITE_DEV_PROXY_TARGET || 'http://localhost:8000'

  return {
    plugins: [
      react(),
      tailwindcss(),
      tsconfigPaths(),
      devBranding(env.VITE_DEV_BRANDING_TENANT),
    ],
    resolve: {
      alias: {
        "@core": path.resolve(__dirname, "../../modules/core/src"),
        "@infrastructure": path.resolve(__dirname, "../../modules/infrastructure/src"),
        "@presentation": path.resolve(__dirname, "../../modules/presentation/src"),
      },
      dedupe: ["zod", "react", "react-dom", "react-router-dom", "@tanstack/react-query", "framer-motion", "zustand"],
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: devProxyTarget,
          changeOrigin: true,
          secure: false,
          configure: (proxy) => {
            proxy.on('proxyRes', (proxyRes) => {
              const setCookie = proxyRes.headers['set-cookie']
              if (!setCookie) return

              // Rewrite cookie agar browser di localhost (HTTP biasa) bisa menerima cookie:
              // 1. Hapus Domain & Secure
              // 2. Ganti SameSite=None menjadi SameSite=Lax
              // 3. Hapus Partitioned
              proxyRes.headers['set-cookie'] = setCookie.map((cookie) =>
                cookie
                  .replace(/;\s*Domain=[^;]+/gi, '')
                  .replace(/;\s*Secure/gi, '')
                  .replace(/;\s*SameSite=None/gi, '; SameSite=Lax')
                  .replace(/;\s*Partitioned/gi, '')
              )
            })
          },
        },
      },
    },
  }
})
