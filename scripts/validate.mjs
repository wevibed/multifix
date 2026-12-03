import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { WORK } from '../src/work.js'
import { HOTSPOTS, CFG } from '../src/config.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public')
const scene = fs.readFileSync(path.join(root, 'src/scene.js'), 'utf8')
const app = fs.readFileSync(path.join(root, 'src/App.jsx'), 'utf8')
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
const errors = []

const checkFile = (url, description) => {
  const file = path.join(publicDir, url.replace(/^\/+/, ''))
  if (!fs.existsSync(file)) errors.push(`${description} is missing: ${url}`)
}

for (const item of WORK) {
  checkFile(item.src, 'Sample full-size photograph')
  checkFile(item.thumb, 'Sample thumbnail')
}

for (const hotspot of Object.values(HOTSPOTS)) {
  for (const photo of hotspot.photos || []) checkFile(photo.replace('/work/', '/work/thumbs/').replace(/\.webp$/i, '-thumb.webp'), `Hotspot thumbnail for ${hotspot.title}`)
}

const sceneIds = new Set([...scene.matchAll(/\{ id: '([^']+)'/g)].map((match) => match[1]))
const configIds = new Set(Object.keys(HOTSPOTS))
for (const id of sceneIds) if (!configIds.has(id)) errors.push(`Scene hotspot "${id}" has no matching content entry`)
for (const id of configIds) if (!sceneIds.has(id)) errors.push(`Content entry "${id}" has no matching scene hotspot`)

if (WORK.length !== 48) errors.push(`Expected 48 sample photographs, found ${WORK.length}`)
if (new Set(WORK.map((item) => item.category)).size !== 8) errors.push('Expected eight product collections')
if (!app.includes('collection-stage') || !app.includes('showcase-card') || !app.includes('COLLECTION_COPY')) errors.push('3D image-card collection carousel is missing')
if (!app.includes('handleCarouselTouchStart') || !app.includes('carousel-arrow') || !app.includes('collection-dots')) errors.push('Carousel controls are missing')
if (!app.includes('Load more photographs') || !app.includes('visiblePhotoCount')) errors.push('Progressive photo loading is missing')
if (!CFG.demoMode || CFG.whatsapp || CFG.phoneDisplay || CFG.email || CFG.address || CFG.mapUrl) errors.push('Demo must not contain real business contact details')
if (!html.includes('noindex,nofollow')) errors.push('Demo metadata should discourage search indexing')
const forbiddenBrand = 'Multi' + 'Fix'
if (new RegExp(`${forbiddenBrand}|263774268284|multifixaluminium@gmail.com|53 Rotten Row|Harare`, 'i').test(app + scene + html + JSON.stringify(CFG))) errors.push('Client-specific identity or contact information remains')
if (/wa\.me\/|mailto:|tel:/i.test(app + html)) errors.push('A live contact destination remains in the demo')
if (/Jaylink|JAYLINK|263781662907|TV units|wardrobes|fitted kitchens/i.test(app + scene)) errors.push('Legacy brand or unsupported service wording remains')

if (errors.length) {
  console.error('Demo validation failed:')
  errors.forEach((error) => console.error(`- ${error}`))
  process.exit(1)
}

console.log('Architectural showroom demo validation passed.')
console.log(`- ${WORK.length} sample photographs and thumbnails found`)
console.log(`- ${configIds.size} scene hotspots match product content`)
console.log('- No client identity or contact details')
console.log('- Enquiry preview has no live contact destination')
