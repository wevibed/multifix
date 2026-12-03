# Your Brand — Architectural Showroom Demo

A reusable React + Vite + Three.js website demonstration for businesses working with aluminium doors, windows, glass and architectural finishes.

This demo has **no client business identity or contact details**. It uses a neutral placeholder brand, sample product imagery, generic service copy and a non-submitting enquiry preview.

## Important demo disclosure

- The photographs are sample visual assets retained from a previous aluminium-and-glass website project. They are included only to demonstrate the gallery layout and must not be presented as another business's completed work.
- Replace the sample images with the prospective client's own approved project photographs before launch.
- Replace the placeholder brand with the client's logo, colours and approved wording.
- Add the client's phone, WhatsApp, email, address, map link and preferred enquiry destination in `src/config.js` and the relevant UI.
- The enquiry form is demonstration-only. It does not send, store or transmit visitor details.
- The site metadata is set to `noindex,nofollow` to discourage search indexing of this presentation demo.

## Run locally

```bash
npm install
npm run dev
```

Integrity checks:

```bash
npm test
```

Production build:

```bash
npm run build
npm run preview
```

## Cloudflare Pages

- Framework preset: Vite
- Build command: `npm run build`
- Build output directory: `dist`
- Node.js: 20 or newer

## Main source files

- `src/App.jsx`: 3D showroom UI, navigation, product panels, collection carousel, image gallery and enquiry preview.
- `src/config.js`: neutral demo brand, generic product copy and empty contact fields.
- `src/scene.js`: procedural Three.js environments, camera path, product hotspots and rendering lifecycle.
- `src/work.js`: sample image collection metadata.
- `src/styles.css`: responsive visual system and page layouts.
- `public/work/`: sample WebP images and thumbnails used for layout demonstration.
- `public/brand/`: generic placeholder demo mark and wordmark.

## Included interactions

- Scroll-led 3D showroom with static fallback.
- 3D perspective collection carousel with image-card overlays.
- Touch swipe, previous/next arrows and pagination dots.
- Focused collection gallery with progressive photo reveal.
- Full-size image viewer with keyboard navigation.
- Demo enquiry modal that clearly indicates no message is sent.
- Responsive layout and reduced-motion support.

## Before using this for a real client

Replace the brand, copy, photos, metadata, services and contact details. Verify all claims with the client and connect a real enquiry channel only after they approve it.
