import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build` writes one self-contained file: dist/index.html
export default defineConfig({
  plugins: [react(), viteSingleFile()],
})
