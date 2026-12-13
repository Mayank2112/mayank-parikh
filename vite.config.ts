/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Root-absolute base: the invite lives at /wedding/invite, so relative asset paths would break there.
  // GitHub Pages project sites are served under /<repo>/, so the workflow sets VITE_BASE_PATH.
  base: process.env.VITE_BASE_PATH ?? '/',
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
