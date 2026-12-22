import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Two pages: the site itself, and the return page of a web sign in (OpenRouter), which hands the
// provider's answer back to the page that opened the popup and loads nothing else of the site.
const PAGES = { main: 'index.html', callback: 'callback.html' };

export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { input: PAGES } },
});
