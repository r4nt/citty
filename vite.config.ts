import { defineConfig, Plugin } from 'vite';

function computeAppVersion(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}-${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
  const sha = process.env.GITHUB_SHA?.slice(0, 7);
  return sha ? `${stamp}-${sha}` : stamp;
}

function versionManifestPlugin(version: string): Plugin {
  const payload = JSON.stringify({ version });
  return {
    name: 'citty-version-manifest',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0].endsWith('/version.json')) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(payload);
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: payload,
      });
    },
  };
}

const APP_VERSION = computeAppVersion();

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
  },
  plugins: [versionManifestPlugin(APP_VERSION)],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
