import { defineConfig } from 'vite';
import { resolve } from 'path';
import { copyFile } from 'fs/promises';

// NoteNova AI — Vite Multi-Page App Configuration
// Sets app/ as the root so all HTML files are served from / (not /app/)
// and bundles every page as a separate entry point for production.

// shared.js is a plain IIFE script (no type="module"), so Vite cannot bundle
// it. This plugin copies it verbatim to dist/ after every build so the
// <script src="./shared.js"> references in all HTML pages resolve correctly
// in production.
const copySharedPlugin = {
  name: 'copy-shared-js',
  async writeBundle() {
    await copyFile(
      resolve(__dirname, 'app/shared.js'),
      resolve(__dirname, 'dist/shared.js')
    );
    console.log('✓ shared.js copied to dist/');
  }
};

export default defineConfig({
  root: 'app',
  plugins: [copySharedPlugin],
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index:         resolve(__dirname, 'app/index.html'),
        login:         resolve(__dirname, 'app/login.html'),
        signup:        resolve(__dirname, 'app/signup.html'),
        high_priority: resolve(__dirname, 'app/high_priority.html'),
        study_hub:     resolve(__dirname, 'app/study_hub.html'),
        archive:       resolve(__dirname, 'app/archive.html'),
        settings:      resolve(__dirname, 'app/settings.html'),
      }
    }
  },
  // Dev server: serve from app/ so paths match production
  server: {
    open: '/index.html'
  }
});
