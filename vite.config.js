import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Set SITE_URL (e.g. https://multifix.co.zw) at build time so og:image and structured data use absolute URLs.
const siteUrl = (process.env.SITE_URL || '').replace(/\/$/, '')
const siteUrlPlugin = () => ({
  name: 'site-url',
  transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl),
})

export default defineConfig({ plugins: [react(), siteUrlPlugin()] })
