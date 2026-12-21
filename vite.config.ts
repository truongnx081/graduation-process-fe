/// <reference types="vitest/config" />
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/setupTests.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // The default 5s per-test timeout is too tight on a loaded machine
    // running the full suite (hundreds of files sharing jsdom + antd
    // rendering at once contend for CPU far more than a single file run).
    testTimeout: 20000,
    maxWorkers: 4,
    coverage: {
      provider: 'v8',
      reportOnFailure: true,
      reporter: ['text', 'html', 'json-summary'],
      include: ['src/**'],
      exclude: [
        'src/main.tsx',
        '**/*.d.ts',
        'src/**/types/**',
        'src/test/**',
        'src/**/*.test.{ts,tsx}',
        'src/dev/**',
        'src/vite-env.d.ts',
        'src/types/**',
        'src/setupTests.ts',
        'src/**/*.md',
      ],
      thresholds: {
        lines: 80,
      },
    },
  },
})


