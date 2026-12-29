import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cmsApi } from './server/cmsApi.ts'

export default defineConfig({
  plugins: [react(), cmsApi()],
})
