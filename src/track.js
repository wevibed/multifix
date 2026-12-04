// Tiny event hook. Works with Plausible, Google Analytics (gtag) or a dataLayer if the client adds one; otherwise it does nothing.
// Events: range_select, photo_view, lightbox_open, shortlist_add, shortlist_remove, enquiry_open, whatsapp_click, call_click
export function track(name, props = {}) {
  try {
    if (window.plausible) window.plausible(name, { props })
    if (window.gtag) window.gtag('event', name, props)
    else if (window.dataLayer) window.dataLayer.push({ event: name, ...props })
    if (import.meta.env.DEV) console.debug('[track]', name, props)
  } catch (error) { /* analytics must never break the site */ }
}
