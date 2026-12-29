import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cmsApi } from './server/cmsApi.ts'

export default defineConfig(({ command, isPreview }) => ({
  // The site lives under the repository name on GitHub Pages.
  base: command === 'build' || isPreview ? '/nhtam.github.io/' : '/',
  plugins: [react(), cmsApi()],
}))
