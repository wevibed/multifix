import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { RANGES, ALL_PHOTOS } from '../src/data.js'
import { CFG, EXTRA_SERVICES } from '../src/config.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pub = (url) => path.join(root, 'public', url.replace(/^\/+/, ''))
const errors = []
const warnings = []

for (const photo of ALL_PHOTOS) {
  if (!fs.existsSync(pub(photo.src))) errors.push(`Missing photo: ${photo.src}`)
  if (!fs.existsSync(pub(photo.thumb))) errors.push(`Missing thumbnail: ${photo.thumb}`)
  if (!photo.alt) errors.push(`No alt text: ${photo.id}`)
}
if (new Set(ALL_PHOTOS.map((p) => p.id)).size !== ALL_PHOTOS.length) errors.push('Duplicate photo ids')
for (const range of RANGES) {
  if (range.photos.length < 2) warnings.push(`Range "${range.name}" has fewer than 2 photos: a thin range is a dead end for browsing`)
}
if (RANGES.length < 3) warnings.push('Fewer than 3 ranges: the "explored" meter will feel pointless')

if (!/^\d{11,15}$/.test(CFG.whatsapp)) errors.push('CFG.whatsapp must be digits only in international format')
if (!CFG.email || !CFG.address || !CFG.phoneDisplay) errors.push('Contact details incomplete in src/config.js')
if (!EXTRA_SERVICES.length) warnings.push('No extra services listed')

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
if (/noindex/i.test(html)) errors.push('index.html contains noindex')
if (/Your Brand/i.test(html + fs.readFileSync(path.join(root, 'src/App.jsx'), 'utf8'))) errors.push('Placeholder brand text found')
if (html.includes('__SITE_URL__') && !process.env.SITE_URL) warnings.push('SITE_URL not set: og:image and structured data URLs will be relative. Build with SITE_URL=https://your-domain')

if (errors.length) {
  console.error('Validation failed:')
  errors.forEach((e) => console.error(`- ${e}`))
  process.exit(1)
}
console.log('Validation passed.')
console.log(`- ${ALL_PHOTOS.length} photos across ${RANGES.length} ranges, all files found`)
warnings.forEach((w) => console.log(`! ${w}`))
