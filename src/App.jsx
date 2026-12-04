import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CFG, waLink, telLink, EXTRA_SERVICES } from './config'
import { RANGES, ALL_PHOTOS, PHOTO_BY_ID, photosOf } from './data'
import { track } from './track'

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const scrollToId = (id) => document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' })
const pad = (n) => String(n).padStart(2, '0')
const exploreTarget = (range) => Math.min(3, range.photos.length)
const siteBase = () => `${location.origin}${location.pathname}`

// Round-robin across ranges so the mixed feed never shows one product type in a long run.
const INTERLEAVED = (() => {
  const lists = RANGES.map((range) => photosOf(range.id))
  const out = []
  for (let i = 0; lists.some((list) => i < list.length); i += 1) lists.forEach((list) => list[i] && out.push(list[i]))
  return out
})()

function usePersisted(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : initial
    } catch (error) { return initial }
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch (error) { /* storage can be unavailable */ }
  }, [key, value])
  return [value, setValue]
}

const Heart = ({ filled }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
    <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
  </svg>
)
const WaIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 21l1.6-4.8A8.5 8.5 0 1 1 8 19.5L3 21zM9 8.5c0 3 3 6 6 6l1.2-1.4-2-1-1 .6c-.8-.3-1.6-1.1-1.9-1.9l.6-1-1-2L9 8.5z" />
  </svg>
)
const Mark = () => (
  <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
    <path d="M5 6h7l8 20h-7z" fill="#f28a24" />
    <path d="M13 6h6l7 18h-6z" fill="#69c82d" />
    <path d="M21 6h5l4 10h-5z" fill="#159fc4" />
  </svg>
)

export default function App() {
  const [rangeId, setRangeId] = useState(RANGES[0].id)
  const [index, setIndex] = useState(0)
  const [shortlist, setShortlist] = usePersisted('mf:shortlist', [])
  const [seen, setSeen] = usePersisted('mf:seen', {})
  const [nudged, setNudged] = usePersisted('mf:nudged', false)
  const [lb, setLb] = useState(null) // { ids, i }
  const [drawer, setDrawer] = useState(null) // { product }
  const [feedFilter, setFeedFilter] = useState('all')
  const [feedLimit, setFeedLimit] = useState(8)
  const [toast, setToast] = useState('')
  const stageTouch = useRef(null)
  const thumbsRef = useRef(null)
  const sentinel = useRef(null)
  const lbPushed = useRef(false)

  const saved = useMemo(() => shortlist.filter((id) => PHOTO_BY_ID[id]), [shortlist])
  const range = RANGES.find((item) => item.id === rangeId)
  const rangeIndex = RANGES.findIndex((item) => item.id === rangeId)
  const rangePhotos = useMemo(() => photosOf(rangeId), [rangeId])
  const n = rangePhotos.length
  const photo = rangePhotos[index]

  const seenIn = (r) => r.photos.filter((p) => seen[p.id]).length
  const isExplored = (r) => seenIn(r) >= exploreTarget(r)
  const exploredCount = RANGES.filter(isExplored).length
  const seenTotal = Object.keys(seen).filter((id) => PHOTO_BY_ID[id]).length

  // Prefer sending people to a range they haven't explored yet.
  const nextRange = useMemo(() => {
    const after = [...RANGES.slice(rangeIndex + 1), ...RANGES.slice(0, rangeIndex)]
    return after.find((r) => !isExplored(r)) || after[0]
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeIndex, seen])

  const markSeen = useCallback((id) => {
    setSeen((current) => {
      if (current[id]) return current
      track('photo_view', { photo: id })
      return { ...current, [id]: 1 }
    })
  }, [setSeen])

  useEffect(() => { if (photo) markSeen(photo.id) }, [photo, markSeen])

  // One gentle nudge toward the shortlist once someone has really been browsing.
  useEffect(() => {
    if (seenTotal >= 6 && saved.length === 0 && !nudged && !drawer && !lb) {
      setNudged(true)
      setToast('Tap the heart on designs you like, then send them all to us on WhatsApp in one go.')
      const timer = setTimeout(() => setToast(''), 7000)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [seenTotal, saved.length, nudged, drawer, lb, setNudged])

  const toggleShort = (id) => {
    const on = saved.includes(id)
    track(on ? 'shortlist_remove' : 'shortlist_add', { photo: id })
    setShortlist(on ? saved.filter((x) => x !== id) : [...saved, id])
  }

  const selectRange = (id, { scroll = true } = {}) => {
    setRangeId(id)
    setIndex(0)
    track('range_select', { range: id })
    if (scroll) requestAnimationFrame(() => scrollToId('explore'))
  }

  const stageGo = (direction) => {
    if (direction > 0 && index >= n) { selectRange(nextRange.id, { scroll: false }); return }
    setIndex((i) => (direction > 0 ? i + 1 : (i - 1 + n) % n))
  }

  useEffect(() => {
    const strip = thumbsRef.current
    const node = strip?.children[Math.min(index, n - 1)]
    if (strip && node) strip.scrollTo({ left: node.offsetLeft - strip.clientWidth / 2 + node.clientWidth / 2, behavior: reduceMotion() ? 'auto' : 'smooth' })
  }, [index, rangeId, n])

  // ---- Lightbox with deep links (#p/<photo-id>) ----
  const openLightbox = (ids, i) => {
    setLb({ ids, i })
    try { history.pushState({ lb: 1 }, '', `#p/${ids[i]}`); lbPushed.current = true } catch (error) { /* ignore */ }
    track('lightbox_open', { photo: ids[i] })
  }
  const closeLightbox = () => {
    if (lbPushed.current) { lbPushed.current = false; history.back(); return }
    try { history.replaceState(null, '', location.pathname + location.search) } catch (error) { /* ignore */ }
    setLb(null)
  }
  useEffect(() => {
    const fromHash = () => {
      const match = location.hash.match(/^#p\/([a-z0-9-]+)$/)
      if (match && PHOTO_BY_ID[match[1]]) {
        const ids = photosOf(PHOTO_BY_ID[match[1]].rangeId).map((p) => p.id)
        setLb((current) => (current && current.ids[current.i] === match[1] ? current : { ids, i: ids.indexOf(match[1]) }))
      } else {
        setLb(null)
      }
    }
    if (location.hash.startsWith('#p/')) fromHash()
    const onPop = () => { fromHash(); lbPushed.current = location.hash.startsWith('#p/') }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const lbId = lb ? lb.ids[lb.i] : null
  useEffect(() => {
    if (!lbId) return
    markSeen(lbId)
    try { history.replaceState(history.state, '', `#p/${lbId}`) } catch (error) { /* ignore */ }
  }, [lbId, markSeen])

  // ---- Infinite feed ----
  const feedList = feedFilter === 'all' ? INTERLEAVED : photosOf(feedFilter)
  useEffect(() => {
    const node = sentinel.current
    if (!node || !('IntersectionObserver' in window)) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setFeedLimit((limit) => limit + 8)
    }, { rootMargin: '600px 0px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [feedFilter])

  const openDrawer = (product = '') => { track('enquiry_open', { product }); setDrawer({ product }) }

  return (
    <>
      <a className="skip" href="#explore">Skip to products</a>

      <header className="top wrap">
        <a className="brand" href="#top" aria-label="Multifix home"><Mark /><span><b>Multifix</b><small>ALUMINIUM · GRANITE · GLASS</small></span></a>
        <nav aria-label="Main">
          <button onClick={() => scrollToId('explore')}>Products</button>
          <button onClick={() => scrollToId('all-work')}>All work</button>
          <button onClick={() => scrollToId('services')}>Services</button>
          <button onClick={() => scrollToId('contact')}>Contact</button>
        </nav>
        <button className="btn sm" onClick={() => openDrawer()}>Get a quote{saved.length > 0 && <span className="badge">{saved.length}</span>}</button>
      </header>

      <main id="top">
        <section className="hero wrap" aria-labelledby="hero-title">
          <p className="eyebrow">REAL INSTALLATIONS · HARARE</p>
          <h1 id="hero-title">See the work.<br /><em>Pick your style.</em></h1>
          <p className="hero-sub">Doors, windows and glass fitted by Multifix. Choose a range to start browsing, tap the heart on what you like and send your shortlist to us on WhatsApp.</p>
          <ul className="rail" aria-label="Product ranges">
            {RANGES.map((item, i) => (
              <li key={item.id}>
                <button className="tile-range" onClick={() => selectRange(item.id)} aria-label={`Explore ${item.name}, ${item.photos.length} photographs`}>
                  <img src={photosOf(item.id)[0].thumb} alt="" loading={i < 3 ? 'eager' : 'lazy'} decoding="async" width={photosOf(item.id)[0].w} height={photosOf(item.id)[0].h} />
                  <span className="tile-shade" aria-hidden="true" />
                  <span className="tile-no">{pad(i + 1)}</span>
                  <span className="tile-copy"><strong>{item.name}</strong><small>{item.photos.length} photos <i aria-hidden="true">→</i></small></span>
                </button>
              </li>
            ))}
          </ul>
          <p className="trust">Aluminium · Granite · Glass<span aria-hidden="true"> · </span>{CFG.facebookLikes} likes on Facebook</p>
        </section>

        <div className="rangebar" role="navigation" aria-label="Product ranges">
          <div className="wrap rangebar-in">
            <div className="chips">
              {RANGES.map((item) => (
                <button key={item.id} className={`chip${item.id === rangeId ? ' on' : ''}`} aria-current={item.id === rangeId ? 'true' : undefined} onClick={() => selectRange(item.id)}>
                  {isExplored(item) && <span className="tick" aria-label="explored">✓</span>}{item.name}
                </button>
              ))}
            </div>
            <div className="meter" title="Ranges you have browsed">
              <span className="meter-bar" aria-hidden="true"><i style={{ width: `${(exploredCount / RANGES.length) * 100}%` }} /></span>
              <span>{exploredCount}/{RANGES.length} explored</span>
            </div>
          </div>
        </div>

        <section id="explore" className="explorer wrap" aria-labelledby="range-title">
          <div className="explorer-head">
            <p className="eyebrow">RANGE {pad(rangeIndex + 1)} / {pad(RANGES.length)}</p>
            <h2 id="range-title">{range.name}</h2>
            <p>{range.blurb}</p>
          </div>

          <div
            className="stage"
            role="group"
            aria-roledescription="carousel"
            aria-label={`${range.name} photographs`}
            tabIndex={0}
            style={photo ? { '--bg': `url(${photo.thumb})` } : { '--bg': `url(${nextRange.photos.length ? photosOf(nextRange.id)[0].thumb : ''})` }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight') { event.preventDefault(); stageGo(1) }
              if (event.key === 'ArrowLeft') { event.preventDefault(); stageGo(-1) }
            }}
            onTouchStart={(event) => { stageTouch.current = event.touches[0].clientX }}
            onTouchEnd={(event) => {
              if (stageTouch.current === null) return
              const delta = event.changedTouches[0].clientX - stageTouch.current
              if (Math.abs(delta) > 40) stageGo(delta < 0 ? 1 : -1)
              stageTouch.current = null
            }}
          >
            <span className="stage-bg" aria-hidden="true" />
            {photo ? (
              <button className="stage-photo" key={photo.id} onClick={() => openLightbox(rangePhotos.map((p) => p.id), index)} aria-label="View this photograph full screen">
                <img src={photo.src} alt={photo.alt} width={photo.w} height={photo.h} decoding="async" />
              </button>
            ) : (
              <div className="handoff" key="handoff">
                <p className="eyebrow">YOU'VE SEEN ALL {n} {range.name.toUpperCase()}</p>
                <img src={photosOf(nextRange.id)[0].thumb} alt="" />
                <h3>Up next: {nextRange.name}</h3>
                <p>{nextRange.blurb}</p>
                <button className="btn" onClick={() => selectRange(nextRange.id, { scroll: false })}>Explore {nextRange.name} →</button>
                <button className="btn ghost" onClick={() => openDrawer(range.name)}>Ask about {range.name.toLowerCase()}</button>
              </div>
            )}
            <button className="arrow prev" onClick={() => stageGo(-1)} aria-label="Previous photograph">←</button>
            <button className="arrow next" onClick={() => stageGo(1)} aria-label={index >= n ? `Go to ${nextRange.name}` : 'Next photograph'}>→</button>
            {photo && (
              <>
                <span className="stage-count">{pad(index + 1)} / {pad(n)}</span>
                {photo.tag && <span className="stage-tag">{photo.tag}</span>}
                <button className={`heart${saved.includes(photo.id) ? ' on' : ''}`} onClick={() => toggleShort(photo.id)} aria-pressed={saved.includes(photo.id)} aria-label={saved.includes(photo.id) ? 'Remove from shortlist' : 'Add to shortlist'}><Heart filled={saved.includes(photo.id)} /></button>
              </>
            )}
          </div>

          <div className="thumbs" ref={thumbsRef} aria-label="Photographs in this range">
            {rangePhotos.map((p, i) => (
              <button key={p.id} className={i === index ? 'on' : ''} onClick={() => setIndex(i)} aria-label={`Show photograph ${i + 1}`} aria-current={i === index ? 'true' : undefined}>
                <img src={p.thumb} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
            <button className={`thumb-next${index >= n ? ' on' : ''}`} onClick={() => setIndex(n)} aria-label={`Next range: ${nextRange.name}`}><span>Next<br />range →</span></button>
          </div>

          <div className="explorer-actions">
            <button className="btn" onClick={() => openDrawer(range.name)}><WaIcon />Ask about {range.name.toLowerCase()}</button>
            {photo && <button className="btn ghost" onClick={() => toggleShort(photo.id)}><Heart filled={saved.includes(photo.id)} />{saved.includes(photo.id) ? 'Shortlisted' : 'Add to shortlist'}</button>}
          </div>
        </section>

        <section className="more wrap" aria-labelledby="more-title">
          <h2 id="more-title">Keep exploring</h2>
          <ul className="more-grid">
            {[...RANGES].filter((item) => item.id !== rangeId).sort((a, b) => Number(isExplored(a)) - Number(isExplored(b))).map((item) => (
              <li key={item.id}>
                <button className="more-card" onClick={() => selectRange(item.id)}>
                  <img src={photosOf(item.id)[0].thumb} alt="" loading="lazy" decoding="async" />
                  <span className="more-copy"><strong>{item.name}</strong><small>{isExplored(item) ? '✓ Explored' : `${item.photos.length} photos · New`}</small></span>
                </button>
              </li>
            ))}
          </ul>
          {exploredCount === RANGES.length && (
            <p className="done">You've browsed every range. {saved.length ? 'Send your shortlist and we will come back with a quote.' : 'Tap the heart on your favourites and send them to us.'} <button className="link" onClick={() => openDrawer()}>Get a quote →</button></p>
          )}
        </section>

        <section id="all-work" className="feed wrap" aria-labelledby="feed-title">
          <div className="feed-head">
            <div><p className="eyebrow">EVERYTHING WE'VE FITTED</p><h2 id="feed-title">All work</h2></div>
            <div className="chips">
              {[['all', 'All'], ...RANGES.map((item) => [item.id, item.name])].map(([id, label]) => (
                <button key={id} className={`chip${feedFilter === id ? ' on' : ''}`} aria-pressed={feedFilter === id} onClick={() => { setFeedFilter(id); setFeedLimit(8) }}>{label}</button>
              ))}
            </div>
          </div>
          <div className="masonry">
            {feedList.slice(0, feedLimit).map((item) => (
              <div className="tile" key={item.id}>
                <button className="tile-open" onClick={() => openLightbox(feedList.map((p) => p.id), feedList.findIndex((p) => p.id === item.id))} aria-label={`View ${item.alt}`}>
                  <img src={item.thumb} alt={item.alt} loading="lazy" decoding="async" width={item.w} height={item.h} style={{ aspectRatio: `${item.w} / ${item.h}` }} />
                  <span className="tile-label">{item.tag || item.rangeName}</span>
                </button>
                <button className={`heart sm${saved.includes(item.id) ? ' on' : ''}`} onClick={() => toggleShort(item.id)} aria-pressed={saved.includes(item.id)} aria-label={saved.includes(item.id) ? 'Remove from shortlist' : 'Add to shortlist'}><Heart filled={saved.includes(item.id)} /></button>
              </div>
            ))}
          </div>
          <div ref={sentinel} className="sentinel" aria-hidden="true" />
          {feedLimit < feedList.length
            ? <div className="load-more"><button className="btn ghost" onClick={() => setFeedLimit((limit) => limit + 8)}>Show more</button></div>
            : <p className="end">That's the lot for now. <button className="link" onClick={() => openDrawer()}>Tell us what you need →</button></p>}
        </section>

        <section id="services" className="services wrap" aria-labelledby="services-title">
          <p className="eyebrow">ALSO FROM MULTIFIX</p>
          <h2 id="services-title">More than doors and windows</h2>
          <p className="section-lede">Ask for photos and pricing on any of these. We reply on WhatsApp.</p>
          <ul className="service-list">
            {EXTRA_SERVICES.map((name) => (
              <li key={name}><button onClick={() => openDrawer(name)}><span>{name}</span><i aria-hidden="true">Ask →</i></button></li>
            ))}
          </ul>
        </section>

        <section id="contact" className="contact wrap" aria-labelledby="contact-title">
          <div>
            <p className="eyebrow">LET'S TALK</p>
            <h2 id="contact-title">Ready when you are.</h2>
            <p className="section-lede">Send your shortlist, or just tell us what you're planning.</p>
            <div className="contact-actions">
              <a className="btn" href={waLink('Hello Multifix, I would like to discuss a project.')} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp_click', { source: 'contact' })}><WaIcon />Chat on WhatsApp</a>
              <a className="btn ghost" href={telLink} onClick={() => track('call_click', { source: 'contact' })}>Call {CFG.phoneDisplay}</a>
            </div>
          </div>
          <dl className="contact-card">
            <div><dt>Visit</dt><dd><a href={CFG.mapUrl} target="_blank" rel="noopener noreferrer">{CFG.address}</a></dd></div>
            <div><dt>Email</dt><dd><a href={`mailto:${CFG.email}`}>{CFG.email}</a></dd></div>
            <div><dt>Phone</dt><dd><a href={telLink}>{CFG.phoneDisplay}</a></dd></div>
          </dl>
        </section>
      </main>

      <footer className="foot wrap">
        <span>© {new Date().getFullYear()} {CFG.legalName}</span>
        <button className="link" onClick={() => scrollToId('top')}>Back to top ↑</button>
      </footer>

      <div className="dock" role="group" aria-label="Quick actions">
        <button onClick={() => openDrawer()}><Heart filled={saved.length > 0} />Shortlist{saved.length > 0 && <span className="badge">{saved.length}</span>}</button>
        <a href={waLink('Hello Multifix, I would like to discuss a project.')} target="_blank" rel="noopener noreferrer" onClick={() => track('whatsapp_click', { source: 'dock' })}><WaIcon />WhatsApp</a>
        <a href={telLink} onClick={() => track('call_click', { source: 'dock' })}>Call</a>
      </div>

      {saved.length > 0 && !drawer && (
        <button className="fab" onClick={() => openDrawer()}><Heart filled />Send my shortlist ({saved.length})</button>
      )}

      {toast && <div className="toast" role="status">{toast}<button onClick={() => setToast('')} aria-label="Dismiss">×</button></div>}

      {lb && (
        <Lightbox
          lb={lb}
          setLb={setLb}
          saved={saved}
          onToggle={toggleShort}
          onClose={closeLightbox}
          onAsk={(item) => openDrawer(item.rangeName)}
        />
      )}

      {drawer && <Drawer product={drawer.product} saved={saved} onRemove={toggleShort} onClose={() => setDrawer(null)} />}
    </>
  )
}

function useModal(ref, onClose) {
  useEffect(() => {
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const first = ref.current?.querySelector('[data-autofocus]') || ref.current?.querySelector('button, input, select, textarea, a[href]')
    first?.focus()
    const onKey = (event) => {
      if (event.key === 'Escape') { onClose(); return }
      if (event.key !== 'Tab') return
      const nodes = [...(ref.current?.querySelectorAll('button, input, select, textarea, a[href]') || [])].filter((node) => !node.disabled && node.offsetParent !== null)
      if (!nodes.length) return
      const firstNode = nodes[0]
      const lastNode = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === firstNode) { event.preventDefault(); lastNode.focus() }
      else if (!event.shiftKey && document.activeElement === lastNode) { event.preventDefault(); firstNode.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

function Lightbox({ lb, setLb, saved, onToggle, onClose, onAsk }) {
  const ref = useRef(null)
  const touch = useRef(null)
  useModal(ref, onClose)
  const total = lb.ids.length
  const item = PHOTO_BY_ID[lb.ids[lb.i]]
  const step = useCallback((d) => setLb((cur) => (cur ? { ...cur, i: (cur.i + d + total) % total } : cur)), [setLb, total])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'ArrowLeft') step(-1)
      if (event.key === 'ArrowRight') step(1)
    }
    document.addEventListener('keydown', onKey)
    ;[1, -1].forEach((d) => { const nb = PHOTO_BY_ID[lb.ids[(lb.i + d + total) % total]]; if (nb) new Image().src = nb.src })
    return () => document.removeEventListener('keydown', onKey)
  }, [lb, total, step])

  if (!item) return null
  const on = saved.includes(item.id)
  return (
    <div
      ref={ref}
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={item.alt}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      onTouchStart={(event) => { touch.current = event.touches[0].clientX }}
      onTouchEnd={(event) => {
        if (touch.current === null) return
        const delta = event.changedTouches[0].clientX - touch.current
        if (Math.abs(delta) > 50) step(delta < 0 ? 1 : -1)
        touch.current = null
      }}
    >
      <button className="lb-close" data-autofocus onClick={onClose} aria-label="Close">×</button>
      <button className="lb-nav prev" onClick={() => step(-1)} aria-label="Previous photograph">←</button>
      <figure>
        <img key={item.id} src={item.src} alt={item.alt} />
        <figcaption>
          <span>{item.rangeName}{item.tag ? ` · ${item.tag}` : ''} · {lb.i + 1} / {total}</span>
          <span className="lb-actions">
            <button className={`btn sm ghost${on ? ' on' : ''}`} onClick={() => onToggle(item.id)} aria-pressed={on}><Heart filled={on} />{on ? 'Shortlisted' : 'Shortlist'}</button>
            <button className="btn sm" onClick={() => { onClose(); setTimeout(() => onAsk(item), 60) }}><WaIcon />Ask about this</button>
          </span>
        </figcaption>
      </figure>
      <button className="lb-nav next" onClick={() => step(1)} aria-label="Next photograph">→</button>
    </div>
  )
}

function Drawer({ product, saved, onRemove, onClose }) {
  const ref = useRef(null)
  const [sent, setSent] = useState(null)
  useModal(ref, onClose)
  const options = [...RANGES.map((r) => r.name), ...EXTRA_SERVICES]

  const submit = (event) => {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const get = (key) => (values.get(key) || '').toString().trim()
    const lines = ['Hello Multifix, I would like a quote.']
    if (get('name')) lines.push(`Name: ${get('name')}`)
    if (get('area')) lines.push(`Area: ${get('area')}`)
    if (get('product')) lines.push(`Interested in: ${get('product')}`)
    if (get('notes')) lines.push(`Project: ${get('notes')}`)
    if (saved.length) {
      lines.push('', 'Designs I shortlisted on your website:')
      saved.forEach((id, i) => lines.push(`${i + 1}. ${PHOTO_BY_ID[id].rangeName} - ${siteBase()}#p/${id}`))
    }
    const url = waLink(lines.join('\n'))
    track('whatsapp_click', { source: 'drawer', shortlist: saved.length, product: get('product') })
    window.open(url, '_blank', 'noopener')
    setSent(url)
  }

  return (
    <div className="drawer-wrap" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form ref={ref} className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" onSubmit={submit}>
        <button type="button" className="x" onClick={onClose} aria-label="Close">×</button>
        <p className="eyebrow">YOUR ENQUIRY</p>
        <h3 id="drawer-title">{saved.length ? 'Send your shortlist' : 'Tell us what you need'}</h3>

        {saved.length > 0 && (
          <ul className="short-list" aria-label="Shortlisted designs">
            {saved.map((id) => (
              <li key={id}>
                <img src={PHOTO_BY_ID[id].thumb} alt={PHOTO_BY_ID[id].alt} />
                <button type="button" onClick={() => onRemove(id)} aria-label={`Remove ${PHOTO_BY_ID[id].alt} from shortlist`}>×</button>
              </li>
            ))}
          </ul>
        )}

        {sent ? (
          <div className="sent">
            <p>Opening WhatsApp with your enquiry. If nothing opened, tap the button.</p>
            <a className="btn" href={sent} target="_blank" rel="noopener noreferrer">Open WhatsApp</a>
          </div>
        ) : (
          <>
            <label>Your name<input name="name" autoComplete="name" maxLength="80" data-autofocus /></label>
            <label>Suburb or area<input name="area" autoComplete="address-level2" maxLength="80" /></label>
            <label>Interested in
              <select name="product" defaultValue={product || ''}>
                <option value="">Choose (optional)</option>
                {options.map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
            <label>Project details<textarea name="notes" rows="3" maxLength="600" placeholder="New build, renovation, rough sizes, timing…" /></label>
            <button className="btn" type="submit"><WaIcon />Send on WhatsApp</button>
            <small className="form-note">Opens WhatsApp with your message ready to send. Nothing is stored on this website.</small>
          </>
        )}
      </form>
    </div>
  )
}
