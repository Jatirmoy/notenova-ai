import { defineConfig } from 'vite';

// NoteNova AI — Vite Dev Server Configuration
// Sets app/ as the root so all HTML files are served from / (not /app/)

export default defineConfig({
  root: 'app',
  server: {
    open: '/index.html'
  }
});
