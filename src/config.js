// Generic architectural products and demo content. No real business details are configured.

export const FINISHES = {
  'Matte black': { hex: 0x17181a, rough: 0.5, css: '#17181a' },
  Bronze: { hex: 0x5b4331, rough: 0.4, css: '#6b4f38' },
  Silver: { hex: 0xc3c7cb, rough: 0.28, css: '#c3c7cb' },
  White: { hex: 0xf1f1ee, rough: 0.45, css: '#f1f1ee' },
}
export const DEFAULT_FINISH = 'Matte black'
export const CHAPTERS = 6
export const CH_P = [0, 0.2, 0.4, 0.62, 0.75, 0.985]

export const CFG = {
  brand: 'Your Brand',
  shortName: 'Your Brand',
  demoMode: true,
  whatsapp: '',
  phoneDisplay: '',
  email: '',
  address: '',
  mapUrl: '',
}

export const wa = () => '#contact'

// Product panels connect the illustrative 3D tour to sample gallery images.
export const HOTSPOTS = {
  doors: {
    title: 'Sliding & hinged doors',
    kind: 'photos',
    product: 'aluminium sliding or hinged doors',
    description: 'Explore sliding, hinged and patio door installations, with options discussed around your opening and project needs.',
    photos: ['/work/sliding-doors-01.webp', '/work/hinged-doors-01.webp', '/work/patio-sliding-doors-01.webp'],
  },
  windows: {
    title: 'Aluminium windows',
    kind: 'finish',
    product: 'aluminium windows',
    description: 'Explore sample aluminium window styles. Frame finishes can be discussed for your project.',
    photos: ['/work/nc4f-windows-01.webp', '/work/nd4f-windows-01.webp', '/work/nc4f-windows-02.webp'],
  },
  stable: {
    title: 'Kitchen stable doors',
    kind: 'photos',
    product: 'kitchen stable doors',
    description: 'A practical door option for kitchen and service openings. Browse the sample product imagery.',
    photos: ['/work/kitchen-stable-doors-01.webp', '/work/kitchen-stable-doors-02.webp', '/work/kitchen-stable-doors-03.webp'],
  },
  shower: {
    title: 'Shower cubicles',
    kind: 'shower',
    product: 'glass shower cubicles',
    description: 'Glass shower enclosures with hinged or sliding access. Use the controls to explore the illustrative 3D shower door.',
    photos: ['/work/shower-cubicles-01.webp', '/work/shower-cubicles-02.webp'],
  },
  glazing: {
    title: 'Glass & putty glazing',
    kind: 'shop',
    product: 'glass and putty glazing',
    description: 'Discuss glazing requirements for residential and commercial spaces. This 3D entrance is illustrative; actual supplied installations are in the gallery.',
  },
  partitions: {
    title: 'Office partitioning',
    kind: 'finish',
    product: 'aluminium and glass office partitioning',
    description: 'Explore an illustrative office environment and discuss glass and aluminium partitioning for your workspace.',
  },
}

export const PROJECT_TYPES = [
  'Residential',
  'Commercial',
  'Office',
  'Renovation',
  'Other',
]

export const PRODUCTS = [
  'Sliding doors',
  'Hinged doors',
  'Patio sliding doors',
  'Kitchen stable doors',
  'NC4F windows',
  'ND4F windows',
  'Shower cubicles',
  'Office partitioning',
  'Granite cills',
  'Putty glazing',
  'Steel works',
  'Renovations',
  'Not sure yet',
]
