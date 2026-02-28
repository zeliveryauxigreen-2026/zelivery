import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    // Use VITE_PORT if provided, otherwise default to 5174.
    // `strictPort: true` makes Vite fail if the port is unavailable
    // instead of automatically switching to another port.
    port: Number(process.env.VITE_PORT || process.env.PORT) || 5174,
    strictPort: true,
    open: false,
  },
})
