import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function versionJsonPlugin(): Plugin {
  return {
    name: 'block-in-jam-version-json',
    generateBundle() {
      const payload = {
        version: '1.0.0',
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
  plugins: [react(), versionJsonPlugin()],
  server: {
    host: true,
    port: 5173,
  },
});
