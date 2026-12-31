import { useEffect, useMemo, useRef, useState } from 'react'
import watchesData from './data/watches.json'
import './App.css'

type Category = 'Chronograph' | 'Dress' | 'Automatic' | 'Limited Edition'
type Watch = {
  id: number
  name: string
  collection: string
  category: Category
  detail: string
  price: number
  image: string
  tag?: string
  description: string
  movement: string
  case: string
  dial: string
  strap: string
  waterResistance: string
  warranty: string
}
type CartLine = { id: number; quantity: number }
type Page = 'home' | 'collections' | 'craftsmanship' | 'boutique' | 'contact' | 'checkout' | 'product'
type Route = { page: Page; productId?: number }

const watches: Watch[] = watchesData as Watch[]

const filters = ['All', 'Chronograph', 'Dress', 'Automatic', 'Limited Edition'] as const
type Filter = (typeof filters)[number]
const imageUrl = (id: string, width = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`
const currency = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount)
const routeFromHash = (): Route => {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const section = parts[0] || 'home'
  if (section === 'product') return { page: 'product', productId: Number(parts[1]) || 1 }
  if (['collections', 'craftsmanship', 'boutique', 'contact', 'checkout'].includes(section)) return { page: section as Page }
  return { page: 'home' }
}

function Icon({ name, size = 20 }: { name: 'bag' | 'arrow' | 'close' | 'plus' | 'minus' | 'trash' | 'menu' | 'check'; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const }
  if (name === 'bag') return <svg {...common}><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>
  if (name === 'arrow') return <svg {...common}><path d="M4 12h15M13 5l7 7-7 7"/></svg>
  if (name === 'close') return <svg {...common}><path d="m18 6-12 12M6 6l12 12"/></svg>
  if (name === 'plus') return <svg {...common}><path d="M12 5v14M5 12h14"/></svg>
  if (name === 'minus') return <svg {...common}><path d="M5 12h14"/></svg>
  if (name === 'trash') return <svg {...common}><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg>
  if (name === 'menu') return <svg {...common}><path d="M4 7h16M4 12h16M4 17h16"/></svg>
  return <svg {...common}><path d="m5 12 4 4L19 6"/></svg>
}

function App() {
  const [route, setRoute] = useState<Route>(() => routeFromHash())
  const [filter, setFilter] = useState<Filter>('All')
  const [cart, setCart] = useState<CartLine[]>(() => {
    try { return JSON.parse(localStorage.getItem('dark-moon-cart') || '[]') as CartLine[] } catch { return [] }
  })
  const [cartOpen, setCartOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [removing, setRemoving] = useState<number | null>(null)
  const [orderPlaced, setOrderPlaced] = useState(false)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const navigate = (path: string) => {
    const nextHash = `#/${path.replace(/^\//, '')}`
    if (window.location.hash === nextHash) setRoute(routeFromHash())
    else window.location.hash = nextHash
    setCartOpen(false)
    setMobileMenu(false)
    setOrderPlaced(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  useEffect(() => {
    const syncRoute = () => { setRoute(routeFromHash()); setMobileMenu(false); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])
  useEffect(() => { localStorage.setItem('dark-moon-cart', JSON.stringify(cart)) }, [cart])
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target) }
    }), { threshold: 0.12 })
    document.querySelectorAll('.reveal').forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [route, filter])
  useEffect(() => {
    if (!cartOpen) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setCartOpen(false) }
    document.addEventListener('keydown', onKeyDown)
    document.body.classList.add('drawer-open')
    return () => { document.removeEventListener('keydown', onKeyDown); document.body.classList.remove('drawer-open') }
  }, [cartOpen])
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current) }, [])

  const visibleWatches = useMemo(() => filter === 'All' ? watches : watches.filter((watch) => watch.category === filter), [filter])
  const selectedWatch = watches.find((watch) => watch.id === route.productId) || watches[0]
  const itemCount = cart.reduce((total, line) => total + line.quantity, 0)
  const subtotal = cart.reduce((total, line) => total + (watches.find((watch) => watch.id === line.id)?.price || 0) * line.quantity, 0)
  const shipping = subtotal === 0 || subtotal >= 500 ? 0 : 35
  const showToast = (message: string) => {
    setToast(message)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2800)
  }
  const addToCart = (watch: Watch) => {
    setCart((current) => {
      const existing = current.find((line) => line.id === watch.id)
      return existing ? current.map((line) => line.id === watch.id ? { ...line, quantity: line.quantity + 1 } : line) : [...current, { id: watch.id, quantity: 1 }]
    })
    showToast(`${watch.name} added to your bag`)
  }
  const updateQuantity = (id: number, amount: number) => setCart((current) => current.flatMap((line) => line.id === id ? (line.quantity + amount < 1 ? [] : [{ ...line, quantity: line.quantity + amount }]) : [line]))
  const removeLine = (id: number) => { setRemoving(id); window.setTimeout(() => { setCart((current) => current.filter((line) => line.id !== id)); setRemoving(null) }, 260) }
  const submitNewsletter = (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); if (email.trim()) setSubscribed(true) }
  const submitCheckout = (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); setOrderPlaced(true); setCart([]); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  const productCard = (watch: Watch, index: number) => <article className="watch-card reveal" style={{ transitionDelay: `${(index % 4) * 70}ms` }} key={watch.id}>
    <div className="watch-image-wrap"><button className="product-image-link" onClick={() => navigate(`product/${watch.id}`)} aria-label={`View details for ${watch.name}`}><img src={imageUrl(watch.image, 900)} alt={`${watch.name} luxury watch`} loading="lazy" onError={(event) => { event.currentTarget.src = imageUrl('photo-1523170335258-f5ed11844a49', 900) }} /></button>{watch.tag && <span className="watch-tag">{watch.tag}</span>}<button className="quick-add" onClick={() => addToCart(watch)} aria-label={`Add ${watch.name} to cart`}><Icon name="plus" size={18} /></button></div>
    <div className="watch-info"><div><span className="watch-collection">{watch.collection}</span><button className="product-title-link" onClick={() => navigate(`product/${watch.id}`)}>{watch.name}</button><span className="watch-detail">{watch.detail}</span></div><span className="watch-price">{currency(watch.price)}</span></div>
    <button className="add-button" onClick={() => addToCart(watch)}>Add to bag <Icon name="arrow" size={15} /></button>
  </article>

  const catalog = (featured = false) => {
    const products = featured ? watches.slice(0, 4) : visibleWatches
    return <><div className="watch-grid">{products.map(productCard)}</div>{featured && <button className="button button-outline catalog-cta" onClick={() => navigate('collections')}>View all timepieces <Icon name="arrow" size={16} /></button>}</>
  }

  const pageContent = () => {
    if (route.page === 'product') return <main className="inner-page product-page">
      <div className="page-breadcrumb"><button onClick={() => navigate('collections')}>Collections</button><span>/</span><span>{selectedWatch.name}</span></div>
      <section className="product-detail-layout"><div className="product-detail-image"><img src={imageUrl(selectedWatch.image, 1400)} alt={`${selectedWatch.name} watch detail`} onError={(event) => { event.currentTarget.src = imageUrl('photo-1523170335258-f5ed11844a49', 1400) }} /><span className="product-image-note">DARK MOON · {selectedWatch.collection.toUpperCase()}</span></div><div className="product-detail-copy"><span className="eyebrow">{selectedWatch.collection} · {selectedWatch.category}</span><h1>{selectedWatch.name}</h1><span className="product-detail-price">{currency(selectedWatch.price)}</span><p className="product-description">{selectedWatch.description}</p><p className="product-detail-summary">{selectedWatch.detail}</p><div className="product-actions"><button className="button button-dark" onClick={() => addToCart(selectedWatch)}>Add to bag <Icon name="arrow" size={16} /></button><button className="appointment-link" onClick={() => navigate('boutique')}>Arrange a private viewing</button></div><div className="product-accordion"><h2>Details & specifications</h2>{[['Movement', selectedWatch.movement], ['Case', selectedWatch.case], ['Dial', selectedWatch.dial], ['Strap', selectedWatch.strap], ['Water resistance', selectedWatch.waterResistance], ['Warranty', selectedWatch.warranty]].map(([label, value]) => <div className="spec-row" key={label}><span>{label}</span><span>{value}</span></div>)}</div><p className="product-delivery">Complimentary insured delivery · Complimentary returns within 30 days</p></div></section>
      <section className="related-products"><div className="section-heading"><div><span className="eyebrow">A few other things</span><h2>Consider these <em>too.</em></h2></div><button className="text-button" onClick={() => navigate('collections')}>All timepieces <Icon name="arrow" size={15} /></button></div>{catalog(true)}</section>
    </main>

    if (route.page === 'collections') return <main className="inner-page collections-page"><PageIntro eyebrow="The Dark Moon edit" title={<>Find your <em>forever.</em></>} description="Independent watchmaking for the moments that stay with you. Explore our collections, each made with intention in our Swiss atelier." /><div className="collection-page-toolbar"><span>Eight considered timepieces</span><span>Complimentary insured delivery on every order</span></div><div className="filter-row" role="tablist" aria-label="Filter watches by style">{filters.map((item) => <button key={item} role="tab" aria-selected={filter === item} className={filter === item ? 'filter active' : 'filter'} onClick={() => setFilter(item)}>{item}<span>{item === 'All' ? '08' : String(watches.filter((watch) => watch.category === item).length).padStart(2, '0')}</span></button>)}</div>{catalog()}<div className="collection-service-note"><span className="promise-icon">✳</span><p>Not sure where to begin? Our watch specialists are happy to help you find the right piece.</p><button className="text-link" onClick={() => navigate('contact')}>Speak with an advisor <Icon name="arrow" size={15} /></button></div></main>

    if (route.page === 'craftsmanship') return <main className="inner-page editorial-page"><PageIntro eyebrow="A life in the details" title={<>Made with <em>intention.</em></>} description="A Dark Moon watch is not hurried into being. Every line, surface, and mechanism is considered by people who believe that lasting beauty begins with care." /><div className="editorial-hero-image"><img src={imageUrl('photo-1508685096489-7aacd43bd3b1', 1700)} alt="Mechanical watch details in a warm atelier" /></div><section className="craft-story"><div><span className="eyebrow">01 — The movement</span><h2>Precision, with a <em>pulse.</em></h2></div><p>At the heart of every piece is a Swiss mechanical movement, assembled and regulated by hand. Our watchmakers spend days listening to a calibre before it leaves the bench, making tiny adjustments until its rhythm is true. It is not the fastest way to make a watch. It is the way we believe a watch should be made.</p></section><section className="craft-values"><div><span>02</span><h3>Materials with a future</h3><p>Responsibly sourced precious metals, carefully chosen leathers, and sapphire crystal chosen for clarity and resilience. We select materials for the way they age as much as for how they look today.</p></div><div><span>03</span><h3>Small by design</h3><p>Independent means intentional. Our annual production remains small, so every watch receives the attention of a named watchmaker and the kind of finishing that rewards a closer look.</p></div><div><span>04</span><h3>Service for a lifetime</h3><p>Every Dark Moon is supported by a five-year warranty and a dedicated servicing atelier. Years from now, we will still be here to care for the piece you chose today.</p></div></section><div className="center-cta"><p>Good things take the time they need.</p><button className="button button-dark" onClick={() => navigate('collections')}>Explore the watches <Icon name="arrow" size={16} /></button></div></main>

    if (route.page === 'boutique') return <main className="inner-page boutique-page"><PageIntro eyebrow="The Dark Moon atelier · New York" title={<>A place to take your <em>time.</em></>} description="An unhurried introduction to the pieces, the people, and the details that make them. We would love to welcome you." /><div className="boutique-layout"><div className="boutique-photo"><img src={imageUrl('photo-1441986300917-64674bd600d8', 1300)} alt="Warm, light-filled boutique showroom interior" /></div><div className="boutique-details"><span className="eyebrow">Our doors are open</span><h2>Come by <em>anytime.</em></h2><p>Our Crosby Street atelier is a calm corner of the city. Take a seat, try a few pieces, and ask us anything. There is never any obligation, only good conversation.</p><div className="boutique-facts"><div><b>Find us</b><span>18 Crosby Street<br />New York, NY 10013</span></div><div><b>Opening hours</b><span>Tuesday – Saturday<br />10:00 am – 6:00 pm</span></div><div><b>Get in touch</b><a href="tel:+12125550198">+1 212 555 0198</a><a href="mailto:appointments@darkmoon.com">appointments@darkmoon.com</a></div></div><button className="button button-dark" onClick={() => navigate('contact')}>Request a private appointment <Icon name="arrow" size={16} /></button></div></div><div className="visit-note"><span className="eyebrow">A little note</span><p>We welcome walk-ins, though a private appointment means we can set aside a watch specialist and prepare the pieces you would most like to see.</p></div></main>

    if (route.page === 'contact') return <main className="inner-page contact-page"><PageIntro eyebrow="A real person, always" title={<>We’re here to <em>help.</em></>} description="Questions about a timepiece, servicing, or a visit? Send us a note. Our small team usually replies within one business day." /><div className="contact-layout"><div className="contact-details"><span className="eyebrow">Get in touch</span><h2>Good conversations<br />start <em>here.</em></h2><a href="mailto:hello@darkmoon.com">hello@darkmoon.com</a><a href="tel:+12125550198">+1 212 555 0198</a><p>18 Crosby Street<br />New York, NY 10013<br /><br />Tuesday – Saturday<br />10:00 am – 6:00 pm</p><button className="text-link" onClick={() => navigate('boutique')}>Visit the atelier <Icon name="arrow" size={15} /></button></div><form className="contact-form" onSubmit={(event) => { event.preventDefault(); showToast('Thank you. We’ll be in touch shortly.'); event.currentTarget.reset() }}><span className="eyebrow">Send a note</span><label>Your name<input name="name" autoComplete="name" required /></label><label>Email address<input name="email" type="email" autoComplete="email" required /></label><label>How can we help?<select name="subject" defaultValue=""><option value="" disabled>Select a topic</option><option>Choosing a timepiece</option><option>Care & servicing</option><option>Appointments</option><option>Something else</option></select></label><label>Your message<textarea name="message" rows={4} required /></label><button className="button button-dark" type="submit">Send your message <Icon name="arrow" size={16} /></button></form></div></main>

    if (route.page === 'checkout') return <main className="inner-page checkout-page">{orderPlaced ? <section className="order-success"><span className="success-mark"><Icon name="check" size={27} /></span><span className="eyebrow">A thoughtful choice</span><h1>Thank you for choosing <em>Dark Moon.</em></h1><p>Your order request is with our team. A watch specialist will be in touch shortly to confirm the details and arrange insured delivery.</p><button className="button button-dark" onClick={() => navigate('collections')}>Continue exploring <Icon name="arrow" size={16} /></button></section> : <><div className="page-breadcrumb"><button onClick={() => navigate('collections')}>Collections</button><span>/</span><span>Secure checkout</span></div><PageIntro eyebrow="A considered purchase" title={<>Your details, <em>please.</em></>} description="Share a few details so our team can prepare your order and coordinate insured delivery." /><div className="checkout-layout"><form className="checkout-form" onSubmit={submitCheckout}><section className="form-section"><span className="form-step">01</span><div className="form-section-content"><h2>Contact information</h2><label>Email address<input type="email" name="email" autoComplete="email" placeholder="you@example.com" required /></label><label>Phone number <span className="optional">Optional</span><input type="tel" name="phone" autoComplete="tel" placeholder="+1 212 555 0000" /></label></div></section><section className="form-section"><span className="form-step">02</span><div className="form-section-content"><h2>Where should we send it?</h2><div className="form-two-col"><label>First name<input name="firstName" autoComplete="given-name" required /></label><label>Last name<input name="lastName" autoComplete="family-name" required /></label></div><label>Street address<input name="address" autoComplete="street-address" required /></label><label>Apartment, suite, etc. <span className="optional">Optional</span><input name="addressLine2" autoComplete="address-line2" /></label><div className="form-two-col"><label>City<input name="city" autoComplete="address-level2" required /></label><label>Postal code<input name="postalCode" autoComplete="postal-code" required /></label></div><div className="form-two-col"><label>Country / region<select name="country" autoComplete="country-name" defaultValue="United States"><option>United States</option><option>Canada</option><option>United Kingdom</option><option>Switzerland</option><option>France</option><option>Other</option></select></label><label>State<input name="state" autoComplete="address-level1" required /></label></div></div></section><section className="form-section"><span className="form-step">03</span><div className="form-section-content"><h2>A note for our atelier</h2><label>Anything we should know? <span className="optional">Optional</span><textarea name="note" rows={3} placeholder="A delivery preference, gift note, or question for your watch specialist…" /></label><label className="checkbox-label"><input type="checkbox" name="updates" /><span>Please send me occasional notes from the atelier.</span></label></div></section><button className="button button-dark place-order-button" type="submit" disabled={!cart.length}>Request my order <Icon name="arrow" size={16} /></button><p className="checkout-legal">No payment is collected on this page. A Dark Moon specialist will confirm your order and payment securely by phone.</p></form><aside className="order-summary"><span className="eyebrow">Your selection</span><h2>Order summary <span>({itemCount})</span></h2>{cart.length ? <div className="order-items">{cart.map((line) => { const watch = watches.find((item) => item.id === line.id); if (!watch) return null; return <div className="order-item" key={line.id}><div className="order-item-image"><img src={imageUrl(watch.image, 200)} alt="" /><span>{line.quantity}</span></div><div className="order-item-info"><b>{watch.name}</b><span>{watch.collection}</span></div><strong>{currency(watch.price * line.quantity)}</strong></div> })}</div> : <div className="checkout-empty">Your bag is empty. <button onClick={() => navigate('collections')}>Explore the collection</button></div>}<div className="summary-row"><span>Subtotal</span><span>{currency(subtotal)}</span></div><div className="summary-row"><span>Insured shipping</span><span>{shipping === 0 ? 'Complimentary' : currency(shipping)}</span></div><div className="summary-row checkout-total"><span>Estimated total</span><span>{currency(subtotal + shipping)}</span></div><p className="checkout-summary-note">Your watch will be carefully prepared and shipped fully insured. Our team will confirm the delivery date with you.</p><button className="text-link" onClick={() => navigate('collections')}>Continue shopping <Icon name="arrow" size={14} /></button></aside></div></>}</main>

    return <main><section className="hero" id="home"><div className="hero-copy"><span className="eyebrow hero-eyebrow">A quieter kind of extraordinary</span><h1>Time, made<br /><em>meaningful.</em></h1><p>Considered by hand. Made to be lived in.<br />A lifetime, held in every detail.</p><button className="button button-dark hero-cta" onClick={() => navigate('collections')}>Explore the collection <Icon name="arrow" size={17} /></button><div className="hero-footnote"><span className="hero-rule" />Independent Swiss watchmaking since 1987</div></div><div className="hero-visual"><img src={imageUrl('photo-1524805444758-089113d48a6d', 1600)} alt="Refined luxury timepiece with a warm champagne dial" fetchPriority="high" /><div className="hero-image-wash"/><div className="hero-caption"><span>01 / 04</span><span>THE CELESTIA MOONPHASE</span><span>VIEW STORY ↗</span></div><div className="hero-seal"><span>SWISS<br />MADE</span><b>✳</b><span>SINCE<br />1987</span></div></div><div className="hero-side-note">MADE SLOWLY · WORN FOREVER</div></section><section className="intro-strip reveal"><span className="eyebrow">Objects with a point of view</span><p>There is a certain <em>stillness</em> to a well-made watch.<br className="desktop-break" /> A reminder that the best things are never in a hurry.</p><button onClick={() => navigate('craftsmanship')} className="text-link">Our approach <Icon name="arrow" size={15} /></button></section><section className="collection section-wrap"><div className="section-heading reveal"><div><span className="eyebrow">The Dark Moon edit</span><h2>Find your <em>forever.</em></h2></div><p>Each piece is a study in restraint —<br />made for the moments that matter.</p></div>{catalog(true)}</section><section className="home-editorial"><div className="home-editorial-image"><img src={imageUrl('photo-1508685096489-7aacd43bd3b1', 1100)} alt="Fine mechanical watchmaking craftsmanship" loading="lazy" /></div><div className="home-editorial-copy"><span className="eyebrow">The art of keeping time</span><h2>Craft is what<br />you <em>don’t</em> see.</h2><p>More than two hundred components, brought together by a single pair of hands. Made slowly, and made to be lived in.</p><button className="text-link" onClick={() => navigate('craftsmanship')}>Discover our craftsmanship <Icon name="arrow" size={15} /></button></div></section><section className="home-appointment"><span className="eyebrow">A moment, just for you</span><h2>See how it <em>feels.</em></h2><p>Join us for a private viewing at our New York atelier.</p><button className="button button-outline" onClick={() => navigate('boutique')}>Visit our boutique <Icon name="arrow" size={16} /></button></section></main>
  }

  return <div className="site-shell">
    <div className="announcement"><span>Complimentary insured delivery on all orders over $500</span><span className="announcement-mark">✳</span><button onClick={() => navigate('boutique')}>Discover our private atelier <Icon name="arrow" size={13} /></button></div>
    <header className="site-header"><button className="wordmark wordmark-button" onClick={() => navigate('home')} aria-label="Dark Moon home"><span>Dark Moon</span><i>TIMEPIECES · EST. 1987</i></button><nav className={`main-nav ${mobileMenu ? 'nav-open' : ''}`} aria-label="Main navigation"><button className={route.page === 'collections' ? 'current' : ''} onClick={() => navigate('collections')}>Collections</button><button className={route.page === 'craftsmanship' ? 'current' : ''} onClick={() => navigate('craftsmanship')}>Craftsmanship</button><button className={route.page === 'boutique' ? 'current' : ''} onClick={() => navigate('boutique')}>Boutique</button><button className={route.page === 'contact' ? 'current' : ''} onClick={() => navigate('contact')}>Contact</button></nav><div className="header-actions"><button className="bag-button" aria-label={`Open shopping bag, ${itemCount} items`} onClick={() => setCartOpen(true)}><Icon name="bag" size={20} /><span>Bag</span><b className={itemCount ? 'badge badge-pulse' : 'badge'}>{itemCount}</b></button><button className="mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle navigation"><Icon name={mobileMenu ? 'close' : 'menu'} size={22} /></button></div></header>
    {pageContent()}
    <footer className="site-footer"><div className="footer-main"><div className="footer-brand"><button className="wordmark wordmark-button" onClick={() => navigate('home')}><span>Dark Moon</span><i>TIMEPIECES · EST. 1987</i></button><p>Timepieces for those who know<br />that time is the real luxury.</p><div className="social-links"><a href="https://www.instagram.com/" aria-label="Instagram">ig</a><a href="https://www.pinterest.com/" aria-label="Pinterest">p</a></div></div><div className="footer-links"><h3>Explore</h3><button onClick={() => navigate('collections')}>Collections</button><button onClick={() => navigate('boutique')}>Private appointments</button><button onClick={() => navigate('craftsmanship')}>Care & servicing</button><button onClick={() => navigate('contact')}>Shipping & warranty</button></div><div className="footer-boutique"><h3>Our boutique</h3><p>18 Crosby Street, New York, NY 10013</p><p>Tue – Sat, 10am – 6pm</p><a href="mailto:hello@darkmoon.com">hello@darkmoon.com</a><a href="tel:+12125550198">+1 212 555 0198</a><button onClick={() => navigate('boutique')}>Plan your visit <Icon name="arrow" size={13} /></button></div><div className="newsletter"><h3>A letter, now and then.</h3><p>Notes from the atelier, new arrivals, and little things worth your time.</p><form onSubmit={submitNewsletter}><label className="sr-only" htmlFor="newsletter-email">Your email address</label><input id="newsletter-email" type="email" placeholder="Your email address" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={subscribed} /><button type="submit" aria-label="Subscribe to newsletter" disabled={subscribed}>{subscribed ? <Icon name="check" size={18} /> : <Icon name="arrow" size={18} />}</button></form>{subscribed && <span className="subscribe-success">Thank you — you’re on the list.</span>}</div></div><div className="footer-bottom"><span>© 2026 Dark Moon Timepieces</span><span>Designed for the long run.</span><div><button onClick={() => navigate('contact')}>Privacy policy</button><button onClick={() => navigate('contact')}>Terms & conditions</button></div></div></footer>
    <div className={`drawer-backdrop ${cartOpen ? 'backdrop-visible' : ''}`} onClick={() => setCartOpen(false)} aria-hidden="true"/><aside className={`cart-drawer ${cartOpen ? 'drawer-visible' : ''}`} aria-label="Shopping bag" aria-modal="true" role="dialog" aria-hidden={!cartOpen}><div className="drawer-header"><div><span className="eyebrow">Your selection</span><h2>Your bag <span>({itemCount})</span></h2></div><button className="icon-button" onClick={() => setCartOpen(false)} aria-label="Close shopping bag"><Icon name="close" size={22} /></button></div>{cart.length ? <><div className="cart-items">{cart.map((line) => { const watch = watches.find((item) => item.id === line.id); if (!watch) return null; return <div className={`cart-line ${removing === line.id ? 'line-removing' : ''}`} key={line.id}><img src={imageUrl(watch.image, 240)} alt="" /><div className="cart-line-info"><span className="watch-collection">{watch.collection}</span><button className="cart-product-link" onClick={() => navigate(`product/${watch.id}`)}>{watch.name}</button><span className="cart-line-price">{currency(watch.price)}</span><div className="quantity-control"><button onClick={() => updateQuantity(line.id, -1)} aria-label={`Decrease ${watch.name} quantity`}><Icon name="minus" size={14} /></button><span>{line.quantity}</span><button onClick={() => updateQuantity(line.id, 1)} aria-label={`Increase ${watch.name} quantity`}><Icon name="plus" size={14} /></button></div></div><button className="remove-button" onClick={() => removeLine(line.id)} aria-label={`Remove ${watch.name}`}><Icon name="trash" size={17} /></button></div> })}</div><div className="cart-summary"><button className="clear-cart" onClick={() => setCart([])}>Delete all</button><div className="summary-row"><span>Subtotal</span><span>{currency(subtotal)}</span></div><div className="summary-row shipping-row"><span>Insured shipping</span><span>{shipping === 0 ? 'Complimentary' : currency(shipping)}</span></div><div className="summary-row total-row"><span>Total</span><span>{currency(subtotal + shipping)}</span></div><p className="shipping-note">{subtotal >= 500 ? 'Your order ships fully insured, on us.' : `Add ${currency(500 - subtotal)} for complimentary insured shipping.`}</p><button className="button button-dark checkout-button" onClick={() => navigate('checkout')}>Continue to checkout <Icon name="arrow" size={16} /></button><p className="secure-note">Personal service · Secure, insured delivery</p></div></> : <div className="empty-cart"><span className="empty-bag"><Icon name="bag" size={28} /></span><h3>A little room for something timeless.</h3><p>Your bag is waiting for the piece that feels like you.</p><button className="button button-dark" onClick={() => navigate('collections')}>Explore the collection <Icon name="arrow" size={16} /></button></div>}</aside>
    <div className={`toast ${toast ? 'toast-visible' : ''}`} role="status"><span className="toast-check"><Icon name="check" size={15} /></span>{toast}</div>
  </div>
}

function PageIntro({ eyebrow, title, description }: { eyebrow: string; title: React.ReactNode; description: string }) {
  return <header className="page-intro"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></header>
}

export default App
