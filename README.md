# Multifix Aluminium, Granite and Glass: website

React + Vite, no 3D, about 54 KB of JavaScript gzipped. Built for one outcome: **visitors spend their time exploring products**, then send us what they like on WhatsApp.

## How the site keeps people exploring

| Tactic | What it does |
|---|---|
| Product wall as the hero | No brand speech first. Five range tiles with real photos are the first thing on screen, one tap from browsing. |
| Inline explorer, not a gallery page | Swipe or arrow through a range in place, with a thumbnail strip. Full-screen view is one tap away. |
| Hand-off slide | At the end of a range, the last slide offers the next range (preferring one the visitor has not seen). No dead ends. |
| "Explored" meter | Sticky bar shows ticks per range and a progress meter. A range counts as explored after 3 photos viewed. |
| Keep exploring cards | Unseen ranges are listed first. |
| Shortlist hearts | Every photo can be hearted. Hearts persist on the device. |
| One-tap WhatsApp shortlist | The enquiry arrives with the exact designs (deep links like `/#p/hinged-doors-02`), name, area and notes. Sales gets a qualified lead. |
| Infinite "All work" feed | Mixed and interleaved so no product type dominates. |
| One gentle nudge | After 6 photos viewed with no hearts, a single toast explains the shortlist. |
| Mobile dock | Shortlist, WhatsApp and Call are always one thumb away. |
| Light on data | About 2 MB of photos in total, thumbnails for grids, full images only in the viewer. |

## Measuring it
`src/track.js` sends events to Plausible, Google Analytics (gtag) or a dataLayer if the client adds one. Nothing is sent otherwise.

Events: `range_select`, `photo_view`, `lightbox_open`, `shortlist_add`, `shortlist_remove`, `enquiry_open`, `whatsapp_click`, `call_click`.

Suggested numbers to review after 30 days: photos viewed per session, share of sessions that view 2+ ranges, shortlist rate, WhatsApp clicks per 100 sessions.

## Run
```bash
npm install
npm run dev
npm test          # validates photos, config and metadata
SITE_URL=https://your-domain npm run build
```
Cloudflare Pages: framework Vite, build `npm run build`, output `dist`, Node 20+. Set the `SITE_URL` environment variable so social previews and structured data use absolute URLs.

## Editing content
- Contact details and the extra services list: `src/config.js`
- Photos, captions, tags, range blurbs: `src/data.js` (generated, safe to edit by hand)
- Adding photos: edit the RANGES list in `tools/prepare-photos.py`, then run `python3 tools/prepare-photos.py <photo-folder>`. Ranges with fewer than 2 photos trigger a warning in `npm test` because they are dead ends.

## Before launch: confirm with the client
- Business hours (Google lists "open 24 hours"; the site does not claim any hours yet)
- The "5,700+ likes on Facebook" line (from the Google listing) and a Facebook link
- Official logo file (the header uses a simple recreated mark and typed name)
- The "Folding" tag on one sliding-door photo, and every photo caption
- Which of granite cills, putty glazing, steel works, office partitioning and renovations have photos to add as new ranges
