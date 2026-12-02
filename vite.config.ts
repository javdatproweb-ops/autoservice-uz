import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createApiApp } from './server/app';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'usta-auto-api-middleware',
      configureServer(server) {
        const apiApp = createApiApp();
        server.middlewares.use(apiApp);
      },
      configurePreviewServer(server) {
        const apiApp = createApiApp();
        server.middlewares.use(apiApp);
      },
    },
  ],
});
