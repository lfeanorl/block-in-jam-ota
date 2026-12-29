import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const pkg = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8')
) as { version?: string };
const appVersion = typeof pkg.version === 'string' && pkg.version.trim() ? pkg.version.trim() : '1.0.0';

function versionJsonPlugin(): Plugin {
  return {
    name: 'block-in-jam-version-json',
    generateBundle() {
      const payload = {
        version: appVersion,
        buildId: String(Date.now()),
      };
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify(payload, null, 2),
      });
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  plugins: [react(), versionJsonPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('firebase') || id.includes('@firebase')) return 'vendor-firebase';
            if (id.includes('react-dom') || id.includes('/react/') || id.includes('\\react\\') || id.includes('scheduler')) {
              return 'vendor-react';
            }
            if (id.includes('@capacitor') || id.includes('@capgo')) return 'vendor-capacitor';
          }
          if (id.includes('/src/i18n/locales/') || id.includes('\\src\\i18n\\locales\\')) {
            return 'i18n-locales';
          }
          if (
            id.includes('/src/core/themes/') ||
            id.includes('\\src\\core\\themes\\') ||
            id.includes('/src/components/visuals/') ||
            id.includes('\\src\\components\\visuals\\') ||
            id.includes('/src/components/art/') ||
            id.includes('\\src\\components\\art\\')
          ) {
            return 'themes-visuals';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
});
