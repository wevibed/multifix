// Business details come from the client's public Google Business profile. Confirm every line with the client before launch.
export const CFG = {
  brand: 'Multifix',
  legalName: 'Multifix Aluminium Granite and Glass',
  whatsapp: '263774268284', // international format, digits only
  phoneDisplay: '+263 77 426 8284',
  email: 'multifixaluminium@gmail.com',
  address: '53 Rotten Row, Harare, Zimbabwe',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=53%20Rotten%20Row%20Harare%20Zimbabwe',
  facebookLikes: '5,700+', // from the Google listing; remove if the client prefers
}

export const waLink = (text = '') => `https://wa.me/${CFG.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`
export const telLink = `tel:${CFG.phoneDisplay.replace(/[^+\d]/g, '')}`

// Services listed by the client that have no photo gallery yet. They open an enquiry, never a dead end.
export const EXTRA_SERVICES = ['Office partitioning', 'Granite cills', 'Putty glazing', 'Steel works', 'Renovations']
