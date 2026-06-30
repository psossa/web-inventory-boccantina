import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

// TAURI_DEV_HOST is set by `tauri dev` when testing on a physical mobile device
const host = process.env.TAURI_DEV_HOST;

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    // Prevent Vite from obscuring Rust errors in the Tauri dev console
    clearScreen: false,
    // Tauri expects a fixed, predictable dev server port
    server: {
      port: 3000,
      strictPort: true,
      host: host || '0.0.0.0',
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify file watching settings here; it's disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    // Env variables prefixed with TAURI_ENV_* are exposed to the frontend
    envPrefix: ['VITE_', 'TAURI_ENV_*'],
  };
});
