import { useEffect, useMemo, useRef, useState } from 'react'
import { CFG, wa, HOTSPOTS, PROJECT_TYPES, PRODUCTS, FINISHES, DEFAULT_FINISH, CHAPTERS, CH_P } from './config'
import { WORK } from './work'

const CAPS = [
  'Spaces, finished with precision.',
  'Doors & windows, made to fit.',
  'Everyday spaces, carefully finished.',
  'Glass, glazing & steelwork.',
  'Office spaces, clearly defined.',
  'Let’s shape your next project.',
]
const NAV = [
  ['Home', 0],
  ['Doors & windows', 1],
  ['Shower & glazing', 2],
  ['Commercial', 3],
  ['Our work', 'our-work'],
  ['Contact', 'contact'],
]
const GROUPS = [
  {
    title: 'Doors',
    intro: 'Door options for residential and other project openings.',
    items: ['Sliding doors', 'Hinged doors', 'Patio sliding doors', 'Kitchen stable doors'],
  },
  {
    title: 'Windows',
    intro: 'Aluminium window styles for residential and commercial spaces.',
    items: ['NC4F windows', 'ND4F windows'],
  },
  {
    title: 'Glass & interiors',
    intro: 'Glasswork and room divisions for home and workplace environments.',
    items: ['Shower cubicles', 'Office partitioning', 'Putty glazing'],
  },
  {
    title: 'Finishing & building',
    intro: 'Finishing options for residential and commercial projects.',
    items: ['Granite cills', 'Steel works', 'Renovations'],
  },
]
const CATEGORY_LABELS = [...new Map(WORK.map((item) => [item.category, item.label])).entries()]

const COLLECTION_COPY = {
  'sliding-doors': { line: 'Open up your space.', detail: 'Smooth-gliding aluminium doors for modern living.' },
  'kitchen-stable-doors': { line: 'Practical by design.', detail: 'A functional door solution for everyday kitchen spaces.' },
  'hinged-doors': { line: 'A stronger first impression.', detail: 'Aluminium door solutions built around your space.' },
  'nc4f-windows': { line: 'Let the light in.', detail: 'Aluminium window systems for clean, practical spaces.' },
  'nd4f-windows': { line: 'Designed around your view.', detail: 'Explore our aluminium window installations.' },
  'patio-sliding-doors': { line: 'Bring the outside closer.', detail: 'Connect indoor spaces with the outdoors.' },
  'sliding-door-projects': { line: 'See the difference in detail.', detail: 'Sample project imagery for this website demonstration.' },
  'shower-cubicles': { line: 'A cleaner bathroom finish.', detail: 'Glass shower enclosures for contemporary bathrooms.' },
}

const thumbFor = (src) => src.replace('/work/', '/work/thumbs/').replace(/\.webp$/i, '-thumb.webp')
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const WA_PATH = 'M3 21l1.6-4.8A8.5 8.5 0 1 1 8 19.5L3 21zM9 8.5c0 3 3 6 6 6l1.2-1.4-2-1-1 .6c-.8-.3-1.6-1.1-1.9-1.9l.6-1-1-2L9 8.5z'
const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

export default function App() {
  const cv = useRef(null)
  const story = useRef(null)
  const load = useRef(null)
  const modalRef = useRef(null)
  const lastFocus = useRef(null)
  const sc = useRef(null)

  const [panel, setPanel] = useState(null)
  const [form, setForm] = useState(false)
  const [finish, setFinish] = useState(DEFAULT_FINISH)
  const [ov, setOv] = useState({ door: null, water: null, shop: null })
  const [chapter, setChapter] = useState(0)
  const [hsOn, setHsOn] = useState(false)
  const [sent, setSent] = useState(false)
  const [preparedMessage, setPreparedMessage] = useState('')
  const [filter, setFilter] = useState('all')
  const [visiblePhotoCount, setVisiblePhotoCount] = useState(6)
  const [activeCollectionIndex, setActiveCollectionIndex] = useState(0)
  const carouselTouch = useRef(null)
  const [activeImage, setActiveImage] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)

  const collections = useMemo(() => CATEGORY_LABELS.map(([id, label], index) => {
    const photos = WORK.filter((item) => item.category === id)
    return { id, label, index, photos, count: photos.length, cover: photos[0], peeks: photos.slice(1, 3) }
  }), [])

  const filteredWork = useMemo(
    () => filter === 'all' ? WORK : WORK.filter((item) => item.category === filter),
    [filter],
  )

  const chooseCollection = (id) => {
    setFilter(id)
    setVisiblePhotoCount(6)
    setActiveImage(null)
  }

  const moveCollection = (direction) => {
    setActiveCollectionIndex((current) => (current + direction + collections.length) % collections.length)
  }

  const handleCarouselTouchStart = (event) => {
    carouselTouch.current = event.touches[0].clientX
  }

  const handleCarouselTouchEnd = (event) => {
    if (carouselTouch.current === null) return
    const delta = event.changedTouches[0].clientX - carouselTouch.current
    if (Math.abs(delta) > 38) moveCollection(delta < 0 ? 1 : -1)
    carouselTouch.current = null
  }

  useEffect(() => {
    let cancelled = false
    let showroom = null
    let storyObserver = null
    // Show the branded static hero immediately; the 3D scene upgrades it when ready.
    document.getElementById('boot')?.remove()
    load.current?.classList.add('off')

    const loadShowroom = async () => {
      try {
        // Keep Three.js and the procedural 3D scene out of the first application chunk.
        const { createShowroom } = await import('./scene')
        if (cancelled) return
        const ui = {
          story: story.current,
          load: load.current,
          lbs: [...document.querySelectorAll('.lb')],
          caps: [...document.querySelectorAll('.cap')],
          hotspots: [...document.querySelectorAll('.hs')].map((el) => ({ id: el.dataset.id, el })),
          onChapter: setChapter,
          onHotspotsVisible: (visible) => { setHsOn(visible); if (!visible) setPanel(null) },
          onNoGL: () => {
            document.body.classList.add('nogl')
            load.current?.classList.add('off')
          },
        }
        showroom = createShowroom(cv.current, ui)
        sc.current = showroom
        document.getElementById('boot')?.remove()

        if (story.current && showroom && 'IntersectionObserver' in window) {
          storyObserver = new IntersectionObserver(([entry]) => {
            showroom?.setActive(entry.isIntersecting)
          }, { threshold: 0 })
          storyObserver.observe(story.current)
        }
      } catch (error) {
        if (cancelled) return
        console.error('Your Brand 3D showroom could not be loaded:', error)
        document.body.classList.add('nogl')
        load.current?.classList.add('off')
        document.getElementById('boot')?.remove()
      }
    }

    loadShowroom()
    return () => {
      cancelled = true
      storyObserver?.disconnect()
      showroom?.dispose()
      sc.current = null
    }
  }, [])

  useEffect(() => {
    sc.current?.setFinish(finish)
  }, [finish])

  useEffect(() => {
    if (!form) return undefined
    lastFocus.current = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const first = modalRef.current?.querySelector('input, select, textarea, button:not(.x)')
    first?.focus()

    const handleKeys = (event) => {
      if (event.key === 'Escape') {
        setForm(false)
        return
      }
      if (event.key === 'Tab') {
        const nodes = [...(modalRef.current?.querySelectorAll('button, input, select, textarea, a[href]') || [])]
          .filter((node) => !node.disabled && node.offsetParent !== null)
        if (!nodes.length) return
        const firstNode = nodes[0]
        const lastNode = nodes[nodes.length - 1]
        if (event.shiftKey && document.activeElement === firstNode) {
          event.preventDefault()
          lastNode.focus()
        } else if (!event.shiftKey && document.activeElement === lastNode) {
          event.preventDefault()
          firstNode.focus()
        }
      }
    }
    document.addEventListener('keydown', handleKeys)
    return () => {
      document.removeEventListener('keydown', handleKeys)
      document.body.style.overflow = previousOverflow
      lastFocus.current?.focus?.()
    }
  }, [form])

  useEffect(() => {
    if (!activeImage) return undefined
    const handleKeys = (event) => {
      if (event.key === 'Escape') setActiveImage(null)
      if (event.key === 'ArrowLeft') {
        setActiveImage((current) => {
          const index = filteredWork.findIndex((item) => item.src === current.src)
          return filteredWork[(index - 1 + filteredWork.length) % filteredWork.length]
        })
      }
      if (event.key === 'ArrowRight') {
        setActiveImage((current) => {
          const index = filteredWork.findIndex((item) => item.src === current.src)
          return filteredWork[(index + 1) % filteredWork.length]
        })
      }
    }
    document.addEventListener('keydown', handleKeys)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeys)
      document.body.style.overflow = ''
    }
  }, [activeImage, filteredWork])

  const goto = (target) => {
    setMenuOpen(false)
    if (typeof target === 'number') {
      const max = story.current ? story.current.offsetHeight - innerHeight : 0
      window.scrollTo({ top: CH_P[target] * max, behavior: reduceMotion() ? 'auto' : 'smooth' })
      return
    }
    document.getElementById(target)?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth' })
  }

  const setOverride = (key, value) => {
    setOv((state) => ({ ...state, [key]: value }))
    sc.current?.setOverride(key, value)
  }

  const hot = panel ? HOTSPOTS[panel] : null
  const quoteMessage = hot
    ? `Hello, I would like to enquire about ${hot.product}${hot.kind === 'finish' ? ` in ${finish.toLowerCase()}` : ''}.`
    : 'Hello, I would like to discuss a project.'

  const openQuote = () => {
    setPanel(null)
    setSent(false)
    setPreparedMessage('')
    setForm(true)
  }

  const submit = (event) => {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const get = (key) => (values.get(key) || '').toString().trim()
    const message = [
      `Hello, I would like to discuss a project.`,
      `Name: ${get('name')}`,
      `Phone: ${get('phone')}`,
      `Project type: ${get('type')}`,
      `Product or service: ${get('product')}`,
      `Location: ${get('location') || 'Not provided'}`,
      get('notes') && `Project details: ${get('notes')}`,
    ].filter(Boolean).join('\n')
    setPreparedMessage(message)
    // Demo mode: keep the enquiry local; connect the client's preferred contact channel before launch.
    setSent(true)
  }

  return (
    <>
      <canvas id="c" ref={cv} aria-label="Illustrative 3D architectural products showroom. Scroll to explore." />
      <div className="shade" aria-hidden="true" />
      <div className="lb t" aria-hidden="true" /><div className="lb b" aria-hidden="true" />
      <div id="load" ref={load} aria-label="Loading architectural showroom demo">
        <img src="/brand/demo-logo.svg" alt="Your Brand" />
        <i />
      </div>

      <section id="fb" aria-label="3D tour fallback">
        <img src="/work/sliding-doors-01.webp" alt="" className="fb-image" />
        <div className="fb-content">
          <img src="/brand/demo-logo.svg" alt="Your Brand" className="fb-logo" />
          <p>Aluminium · Granite · Glass</p>
          <h1>Doors, windows and glasswork for your space.</h1>
          <p>A flexible digital showroom concept. Replace the sample imagery and add your business details before launch.</p>
          <div className="fb-actions">
            <a className="btn" href="#our-work">View installations</a>
            <a className="btn ghost" href="#contact">Preview enquiry</a>
          </div>
        </div>
      </section>

      <header className="bar">
        <button className="brand" onClick={() => goto(0)} aria-label="Your Brand home">
          <img src="/brand/demo-mark.svg" alt="" />
          <span><b>Your Brand</b><small>ALUMINIUM · GLASS · INTERIORS</small></span>
        </button>
        <nav className={menuOpen ? 'open' : ''} aria-label="Main navigation">
          {NAV.map(([name, target]) => (
            <button key={name} onClick={() => goto(target)} aria-current={typeof target === 'number' && chapter === target ? 'true' : undefined}>{name}</button>
          ))}
        </nav>
        <button className="menu-toggle" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>
          <span /><span />
        </button>
        <button className="btn sm" onClick={openQuote}>Request a quote</button>
      </header>

      <ol className="dots" aria-label="3D tour chapters">
        {CAPS.map((caption, index) => (
          <li key={caption}>
            <button onClick={() => goto(index)} aria-label={`Chapter ${index + 1}: ${caption}`} aria-current={chapter === index ? 'step' : undefined} />
          </li>
        ))}
      </ol>

      <main aria-live="polite">
        {CAPS.map((caption, index) => (
          <div key={caption} className={'cap' + (index === 0 ? ' hero' : '') + (index === CHAPTERS - 1 ? ' last' : '')}>
            {index === 0 ? <h1>{caption}</h1> : <h2>{caption}</h2>}
            {index === 0 && (
              <>
                <p className="hero-sub">Aluminium doors and windows, kitchen stable doors, shower cubicles, glazing and finishing work.</p>
                <div className="hero-cta">
                  <a className="btn" href="#our-work">Explore installations</a>
                  <button className="btn ghost" onClick={openQuote}>Discuss a project</button>
                </div>
                <span className="hint"><i />Scroll to explore</span>
              </>
            )}
            {index === CHAPTERS - 1 && (
              <div className="cta">
                <button className="btn" onClick={openQuote}>Start your project</button>
                <a className="btn ghost" href="#contact">
                  <Icon d={WA_PATH} />Preview enquiry
                </a>
              </div>
            )}
          </div>
        ))}
        <div id="story" ref={story} aria-hidden="true" />
      </main>

      {Object.keys(HOTSPOTS).map((id) => (
        <button
          key={id}
          data-id={id}
          className={'hs' + (panel === id ? ' on' : '')}
          aria-label={`Explore ${HOTSPOTS[id].title}`}
          aria-expanded={panel === id}
          aria-controls="hotspot-panel"
          aria-hidden={!hsOn}
          tabIndex={hsOn ? 0 : -1}
          onClick={() => setPanel((current) => current === id ? null : id)}
        ><i /></button>
      ))}

      {hot && hsOn && (
        <aside className="panel" id="hotspot-panel" role="dialog" aria-label={hot.title} aria-modal="false">
          <button className="x" onClick={() => setPanel(null)} aria-label="Close product details">×</button>
          {hot.photos?.length > 0 && (
            <div className="panel-gallery">
              {hot.photos.map((src) => (
                <img key={src} src={thumbFor(src)} alt={`${hot.title} sample image`} loading="lazy" decoding="async" />
              ))}
            </div>
          )}
          <div className="panel-copy">
            <p className="eyebrow">PRODUCT DEMO</p>
            <h3>{hot.title}</h3>
            <p>{hot.description}</p>
          </div>
          {hot.kind === 'finish' && (
            <div className="row sw-row" aria-label="Illustrative frame finishes">
              {Object.entries(FINISHES).map(([name, value]) => (
                <button
                  key={name}
                  className="sw"
                  title={name}
                  aria-label={`Select ${name} frame finish`}
                  aria-pressed={finish === name}
                  style={{ background: value.css }}
                  onClick={() => setFinish(name)}
                />
              ))}
              <span className="lab">{finish}</span>
            </div>
          )}
          {hot.kind === 'shower' && (
            <div className="row">
              <button className="pill" aria-pressed={ov.door === true} onClick={() => setOverride('door', ov.door === true ? false : true)}>Move shower door</button>
              <button className="pill" aria-pressed={ov.water !== false} onClick={() => setOverride('water', ov.water === false ? true : false)}>Show water</button>
            </div>
          )}
          {hot.kind === 'shop' && (
            <div className="row">
              <button className="pill" aria-pressed={ov.shop === true} onClick={() => setOverride('shop', true)}>Open entrance</button>
              <button className="pill" aria-pressed={ov.shop === false} onClick={() => setOverride('shop', false)}>Close entrance</button>
            </div>
          )}
          <button className="btn sm" onClick={openQuote}>Preview this enquiry flow</button>
        </aside>
      )}

      <section className="service-section" aria-labelledby="services-title">
        <div className="section-wrap">
          <p className="eyebrow">WHAT WE CAN SHOW</p>
          <h2 id="services-title">Practical work.<br /><em>Considered details.</em></h2>
          <p className="section-lede">Explore a sample range of architectural products and finishes. This demonstration uses illustrative 3D scenes and sample installation imagery.</p>
          <div className="service-grid">
            {GROUPS.map((group, index) => (
              <article className="service-card" key={group.title}>
                <span className="service-no">0{index + 1}</span>
                <h3>{group.title}</h3>
                <p>{group.intro}</p>
                <ul>{group.items.map((item) => <li key={item}>{item}</li>)}</ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="work-section" id="our-work" aria-labelledby="work-title">
        <div className="section-wrap">
          <div className="work-heading">
            <div>
              <p className="eyebrow">PRODUCT COLLECTION DEMO</p>
              <h2 id="work-title">Work that <em>speaks.</em></h2>
            </div>
            <p className="work-intro">Browse by product. Each collection opens a focused gallery of sample project imagery.</p>
          </div>

          {filter === 'all' ? (
            <>
              <div className="collection-summary">
                <span><b>{collections.length}</b> collections</span>
                <i aria-hidden="true" />
                <span><b>{WORK.length}</b> installation photographs</span>
              </div>
              <div className="collection-showcase" onTouchStart={handleCarouselTouchStart} onTouchEnd={handleCarouselTouchEnd}>
                <button className="carousel-arrow carousel-prev" onClick={() => moveCollection(-1)} aria-label="Previous collection">←</button>
                <div className="collection-stage" aria-roledescription="carousel" aria-label="Sample product collections">
                  {collections.map((collection, index) => {
                    const rawOffset = index - activeCollectionIndex
                    const half = Math.floor(collections.length / 2)
                    const offset = rawOffset > half ? rawOffset - collections.length : rawOffset < -half ? rawOffset + collections.length : rawOffset
                    const copy = COLLECTION_COPY[collection.id] || { line: 'Made to fit your space.', detail: 'Explore this product collection.' }
                    return (
                      <button
                        className={`showcase-card${offset === 0 ? ' is-active' : ''}`}
                        key={collection.id}
                        style={{ '--card-offset': offset, '--card-order': Math.abs(offset) }}
                        onClick={() => offset === 0 ? chooseCollection(collection.id) : setActiveCollectionIndex(index)}
                        aria-label={offset === 0 ? `Explore ${collection.label}, ${collection.count} photographs` : `Show ${collection.label}`}
                        aria-current={offset === 0 ? 'true' : undefined}
                        tabIndex={Math.abs(offset) > 1 ? -1 : 0}
                      >
                        <img className="showcase-image" src={collection.cover.thumb} alt="" loading={Math.abs(offset) > 1 ? 'lazy' : 'eager'} decoding="async" />
                        <span className="showcase-shade" aria-hidden="true" />
                        <span className="showcase-count">{String(collection.count).padStart(2, '0')} PHOTOS</span>
                        <span className="showcase-index">{String(index + 1).padStart(2, '0')} / {String(collections.length).padStart(2, '0')}</span>
                        <span className="showcase-copy">
                          <small> SAMPLE COLLECTION {String(index + 1).padStart(2, '0')}</small>
                          <strong>{collection.label}</strong>
                          <em>{copy.line}</em>
                          <span className="showcase-description">{copy.detail}</span>
                          <span className="showcase-cta">EXPLORE COLLECTION <b>↗</b></span>
                        </span>
                      </button>
                    )
                  })}
                </div>
                <button className="carousel-arrow carousel-next" onClick={() => moveCollection(1)} aria-label="Next collection">→</button>
              </div>
              <div className="collection-controls">
                <div className="collection-dots" aria-label="Choose a collection">
                  {collections.map((collection, index) => (
                    <button key={collection.id} className={index === activeCollectionIndex ? 'active' : ''} onClick={() => setActiveCollectionIndex(index)} aria-label={`Show ${collection.label}`} aria-current={index === activeCollectionIndex ? 'true' : undefined} />
                  ))}
                </div>
                <span className="collection-current">{String(activeCollectionIndex + 1).padStart(2, '0')} <i>/</i> {String(collections.length).padStart(2, '0')}</span>
              </div>
              <p className="collection-hint">SWIPE OR USE THE ARROWS TO EXPLORE · SELECT THE CENTRE CARD TO VIEW PHOTOGRAPHS</p>
            </>
          ) : (
            <>
              <div className="collection-detail-head">
                <button className="back-collections" onClick={() => chooseCollection('all')}>
                  <span aria-hidden="true">←</span> All collections
                </button>
                <div className="detail-title-row">
                  <div>
                    <p className="detail-kicker">SELECTED COLLECTION</p>
                    <h3>{collections.find((item) => item.id === filter)?.label}</h3>
                  </div>
                  <span className="detail-count">{filteredWork.length} PHOTOS</span>
                </div>
              </div>
              <div className={`photo-grid${filteredWork.length <= 2 ? ' photo-grid-compact' : ''}`}>
                {filteredWork.slice(0, visiblePhotoCount).map((item, index) => (
                  <button className={`photo-card photo-card-${index % 6}`} key={item.src} onClick={() => setActiveImage(item)} aria-label={`View ${item.label} photograph ${index + 1}`}>
                    <img src={item.thumb} alt={item.alt} loading="lazy" decoding="async" fetchPriority="low" />
                    <span className="photo-card-index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="photo-card-caption">{item.label}</span>
                    <span className="photo-card-expand" aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
              {visiblePhotoCount < filteredWork.length && (
                <div className="load-more-wrap">
                  <button className="load-more" onClick={() => setVisiblePhotoCount((count) => Math.min(count + 6, filteredWork.length))}>
                    Load more photographs <span>＋</span>
                  </button>
                  <p>{Math.min(visiblePhotoCount, filteredWork.length)} of {filteredWork.length} photographs shown</p>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <section className="contact-section" id="contact" aria-labelledby="contact-title">
        <div className="section-wrap contact-layout">
          <div>
            <p className="eyebrow">YOUR NEXT PROJECT</p>
            <h2 id="contact-title">Let's make<br /><em>it happen.</em></h2>
            <p className="section-lede">Tell us what you are planning. This demo shows how a project enquiry could work once your contact details are connected.</p>
          </div>
          <div className="contact-card">
            <p className="contact-label">YOUR BUSINESS CONTACTS</p>
            <a href="#contact" className="contact-value">Add business phone</a>
            <a href="#contact" className="contact-value">Add WhatsApp number</a>
            <a href="#contact" className="contact-value">Add business email</a>
            <a href="#contact" className="contact-value">Add business location</a>
            <button className="btn" onClick={openQuote}>Prepare a project enquiry</button>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <a className="footer-brand" href="#top" onClick={(event) => { event.preventDefault(); goto(0) }}>
          <img src="/brand/demo-logo.svg" alt="Your Brand" />
          <span>ALUMINIUM · GLASS · INTERIORS · DEMO</span>
        </a>
        <a href="#top" onClick={(event) => { event.preventDefault(); goto(0) }}>Back to top ↑</a>
        <small>© {new Date().getFullYear()} Your Brand</small>
      </footer>

      {activeImage && (
        <div className="image-viewer" role="dialog" aria-modal="true" aria-label={`${activeImage.label} photograph`} onClick={(event) => event.target === event.currentTarget && setActiveImage(null)}>
          <button className="viewer-close" onClick={() => setActiveImage(null)} aria-label="Close photograph">×</button>
          <button className="viewer-prev" onClick={() => {
            const index = filteredWork.findIndex((item) => item.src === activeImage.src)
            setActiveImage(filteredWork[(index - 1 + filteredWork.length) % filteredWork.length])
          }} aria-label="Previous photograph">←</button>
          <figure>
            <img src={activeImage.src} alt={activeImage.alt} />
            <figcaption>{activeImage.label}</figcaption>
          </figure>
          <button className="viewer-next" onClick={() => {
            const index = filteredWork.findIndex((item) => item.src === activeImage.src)
            setActiveImage(filteredWork[(index + 1) % filteredWork.length])
          }} aria-label="Next photograph">→</button>
        </div>
      )}

      {form && (
        <div className="modal" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setForm(false)}>
          <form ref={modalRef} onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="quote-title">
            <button type="button" className="x" onClick={() => setForm(false)} aria-label="Close enquiry form">×</button>
            <p className="eyebrow">DEMO ENQUIRY</p>
            <h3 id="quote-title">Tell us about your project.</h3>
            {sent ? (
              <div className="sent-state">
                <p>This is a demonstration enquiry. Connect your business WhatsApp or preferred enquiry system to activate submissions.</p>
                <button className="btn" type="button" onClick={() => setForm(false)}>Close preview</button>
              </div>
            ) : (
              <>
                <label>Name<input name="name" required autoComplete="name" maxLength="100" /></label>
                <label>Phone<input name="phone" type="tel" required autoComplete="tel" maxLength="40" /></label>
                <div className="two">
                  <label>Project type<select name="type" required>{PROJECT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
                  <label>Product / service<select name="product" required>{PRODUCTS.map((product) => <option key={product}>{product}</option>)}</select></label>
                </div>
                <label>Location<input name="location" autoComplete="address-level2" maxLength="120" /></label>
                <label>Project details<textarea name="notes" rows="3" maxLength="1000" placeholder="Measurements, preferred finish or what you need done..." /></label>
                <button className="btn" type="submit"><Icon d={WA_PATH} />Preview enquiry</button>
                <small className="form-note">Demo only: no information is sent or stored. Add your approved contact destination before launch.</small>
              </>
            )}
          </form>
        </div>
      )}
    </>
  )
}
