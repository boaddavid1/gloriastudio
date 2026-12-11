/// <reference types="vitest" />
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const require = createRequire(import.meta.url);

const MIME_TYPES: Record<string, string> = {
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};

function monacoStaticAssetsPlugin(): Plugin {
  let outDir = path.resolve(__dirname, 'dist');
  let isBuild = false;

  const getMonacoVsDir = () => {
    const candidates = [
      path.resolve(__dirname, 'node_modules/monaco-editor/min/vs'),
      path.resolve(__dirname, '../../node_modules/monaco-editor/min/vs'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
    return path.dirname(require.resolve('monaco-editor'));
  };

  return {
    name: 'monaco-static-assets',
    configResolved(config) {
      isBuild = config.command === 'build';
      outDir = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      const vsDir = getMonacoVsDir();
      server.middlewares.use('/monaco-vs', (req, res, next) => {
        const rawUrl = (req.url || '/').split('?')[0];
        const safeRel = path.posix.normalize(rawUrl).replace(/^(\.\.(\/|\\|$))+/, '');
        const filePath = path.join(vsDir, safeRel);
        if (!filePath.startsWith(vsDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          return next();
        }
        const ext = path.extname(filePath).toLowerCase();
        res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
        fs.createReadStream(filePath).pipe(res);
      });
    },
    closeBundle() {
      if (!isBuild) return;
      const vsDir = getMonacoVsDir();
      const targetDir = path.join(outDir, 'monaco-vs');
      fs.mkdirSync(targetDir, { recursive: true });
      fs.cpSync(vsDir, targetDir, { recursive: true, force: true });
    },
  };
}

export default defineConfig({
  plugins: [react(), monacoStaticAssetsPlugin()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
