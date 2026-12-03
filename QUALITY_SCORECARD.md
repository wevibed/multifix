# Architectural Showroom Demo — Quality Notes

| Area | Status | Notes |
|---|---|---|
| Generic branding | PASS | Neutral placeholder logo and brand name |
| Business details | PASS | No real phone, email, address or WhatsApp destination |
| Product presentation | PASS | Eight sample collections in the 3D image-card carousel |
| Gallery | PASS | 48 sample images, thumbnails, progressive reveal and full-size viewer |
| 3D experience | IMPLEMENTED | Scroll-led Three.js showroom with fallback |
| Enquiry flow | DEMO ONLY | Form preview does not send or store visitor details |
| SEO | DEMO SAFE | `noindex,nofollow` metadata |
| Mobile | DEVICE TEST PENDING | Responsive layout and touch carousel; verify on physical devices |
| Performance | REVIEW PENDING | Run production build and inspect on a real device/network |

## Important presentation limitation

The gallery photographs are sample assets from a previous aluminium-and-glass website project. They demonstrate the layout only. Do not present them as a prospective client's own completed work. Replace them with the client's approved project images before launch.

## Checks performed

- All 48 sample image files and thumbnails resolve.
- Eight product collections are present.
- Six 3D scene hotspots match their content.
- Carousel, touch controls, pagination and progressive gallery loading are present.
- No client contact destination is configured.
- Automated validation and JSX syntax checks pass.
- Production build and real-device visual checks remain to be completed locally.
