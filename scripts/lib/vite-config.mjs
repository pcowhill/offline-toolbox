// Vite configuration for the PDF Toolbox build.
//
// The app is built as a static site with a *relative* base ("./"), so the output works at any
// URL prefix: the GitHub Pages project subpath (/<repo>/), the root of a local web server, or
// any other directory on an intranet server.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import react from '@vitejs/plugin-react';
import { mergeConfig } from 'vite';
import { appDir, distDir, repoRoot, sharedDir } from './paths.mjs';

// Applies the saved theme before first paint so there is no light/dark flash.
const THEME_BOOTSTRAP =
  "(function(){try{var t=localStorage.getItem('offline-toolbox:theme');" +
  "if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();";
const THEME_BOOTSTRAP_HASH = crypto.createHash('sha256').update(THEME_BOOTSTRAP).digest('base64');

/**
 * Default Content-Security-Policy. It is the browser-enforced guarantee that the built site
 * never loads code, styles, fonts or images from another host.
 */
export function buildCsp() {
  const policy = {
    'default-src': ["'self'"],
    'script-src': ["'self'", "'wasm-unsafe-eval'", `'sha256-${THEME_BOOTSTRAP_HASH}'`],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:'],
    'font-src': ["'self'", 'data:'],
    'connect-src': ["'self'", 'data:', 'blob:'],
    'worker-src': ["'self'", 'blob:'],
    'media-src': ["'self'", 'data:', 'blob:'],
    'frame-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'none'"],
  };
  return Object.entries(policy)
    .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
    .join('; ');
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Injects theme bootstrap, CSP and privacy meta tags into the HTML entry point. */
function toolboxHtmlPlugin({ csp }) {
  return {
    name: 'offline-toolbox:html',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const isBuild = !ctx.server;
        // The dev server needs inline scripts/websockets for hot reload, so CSP is build-only.
        const injected = [
          isBuild
            ? `<meta http-equiv="Content-Security-Policy" content="${escapeHtml(csp)}" />`
            : '',
          '<meta name="referrer" content="no-referrer" />',
          `<script>${THEME_BOOTSTRAP}</script>`,
        ]
          .filter(Boolean)
          .map((line) => `\n    ${line}`)
          .join('');
        // Insert directly after <meta charset> so the policy governs every later element.
        const charset = /<meta\s+charset=["']?[\w-]+["']?\s*\/?>/i;
        if (!charset.test(html)) throw new Error('HTML entry points must declare <meta charset>');
        return html.replace(charset, (match) => match + injected);
      },
    },
  };
}

function baseConfig({ root, outDir, emptyOutDir, csp }) {
  return {
    configFile: false,
    root,
    base: './',
    publicDir: fs.existsSync(path.join(root, 'public')) ? path.join(root, 'public') : false,
    clearScreen: false,
    resolve: {
      alias: { '@shared': sharedDir },
    },
    plugins: [react(), toolboxHtmlPlugin({ csp })],
    server: {
      fs: { allow: [repoRoot] },
    },
    build: {
      outDir,
      emptyOutDir,
      assetsDir: 'assets',
      sourcemap: false,
      reportCompressedSize: false,
      chunkSizeWarningLimit: 4096,
      // Make worker/module assets use ".js" so that *any* static server (including old
      // python -m http.server versions) serves them with a JavaScript MIME type.
      rolldownOptions: {
        output: {
          assetFileNames: (info) => {
            const name = info.names?.[0] ?? info.name ?? 'asset';
            return name.endsWith('.mjs')
              ? 'assets/[name]-[hash].js'
              : 'assets/[name]-[hash][extname]';
          },
        },
      },
    },
  };
}

/** Vite config for PDF Toolbox, built straight into dist/ (the site root). */
export async function createAppConfig({ outDir } = {}) {
  let config = baseConfig({
    root: appDir,
    outDir: outDir ?? distDir,
    emptyOutDir: true,
    csp: buildCsp(),
  });
  // App-specific build needs (pdf.js runtime data) live next to the app in tool.vite.mjs.
  const extensionFile = path.join(appDir, 'tool.vite.mjs');
  if (fs.existsSync(extensionFile)) {
    const mod = await import(pathToFileURL(extensionFile).href);
    const extension = typeof mod.default === 'function' ? await mod.default() : mod.default;
    config = mergeConfig(config, extension ?? {});
  }
  return config;
}
