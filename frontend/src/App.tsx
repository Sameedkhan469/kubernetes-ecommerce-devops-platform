import { useEffect, useMemo, useState } from 'react'
import { AccountPortal, type AccountPage } from './components/account/AccountPortal'
import {
  ArrowRight, Check, ChevronDown, ChevronRight, Heart, Menu, Minus,
  PackageCheck, Plus, Search, ShieldCheck, ShoppingBag, Star, Truck,
  X, Zap, Headphones, Laptop, Smartphone, Watch, Gamepad2, Camera,
  Speaker, Home, Trash2, Sparkles, Mail, SlidersHorizontal, CircleUserRound
} from 'lucide-react'

type Product = {
  id: string
  name: string
  category: string
  brand: string
  price: number
  oldPrice: number
  rating: number
  reviews: number
  badge?: string
  image: string
  description: string
}

const photo = (id: string, width = 900) =>
  'https://images.unsplash.com/' + id + '?auto=format&fit=crop&w=' + width + '&q=85'

const initialProducts: Product[] = [
  { id: 'p01', name: 'Nova X15 Pro Smartphone', category: 'Smartphones', brand: 'Nova', price: 72999, oldPrice: 82999, rating: 4.8, reviews: 1248, badge: 'BESTSELLER', image: photo('photo-1511707171634-5f897ff02aa9'), description: 'A brilliant AMOLED display, pro-grade camera system and all-day battery in a refined flagship design.' },
  { id: 'p02', name: 'VertexBook Pro 16', category: 'Laptops', brand: 'Vertex', price: 124999, oldPrice: 139999, rating: 4.9, reviews: 862, badge: 'TOP RATED', image: photo('photo-1496181133206-80ce9b88a853'), description: 'A powerful, lightweight laptop built for creative work, development and everyday productivity.' },
  { id: 'p03', name: 'Sonara ANC 700 Headphones', category: 'Audio', brand: 'Sonara', price: 22999, oldPrice: 27999, rating: 4.7, reviews: 2140, badge: 'SALE', image: photo('photo-1505740420928-5e560c06d30e'), description: 'Immersive wireless sound with adaptive noise cancellation and soft all-day comfort.' },
  { id: 'p04', name: 'Pulse Watch 4', category: 'Smart Watches', brand: 'Pulse', price: 15999, oldPrice: 18999, rating: 4.6, reviews: 934, image: photo('photo-1523275335684-37898b6baf30'), description: 'Track activity, stay connected and keep your day in view with a crisp always-on display.' },
  { id: 'p05', name: 'Lumen Studio Mirrorless Camera', category: 'Electronics', brand: 'Lumen', price: 89999, oldPrice: 99999, rating: 4.8, reviews: 402, badge: 'NEW', image: photo('photo-1516035069371-29a1b244cc32'), description: 'Capture the moment with detailed stills, advanced autofocus and high-resolution video.' },
  { id: 'p06', name: 'Arcadia Wireless Controller', category: 'Gaming', brand: 'Arcadia', price: 6499, oldPrice: 7999, rating: 4.5, reviews: 710, image: photo('photo-1592840496694-26d035b52b48'), description: 'Responsive controls, comfortable ergonomics and low-latency wireless play.' },
  { id: 'p07', name: 'Lumen Home Smart Speaker', category: 'Audio', brand: 'Lumen', price: 8499, oldPrice: 10999, rating: 4.4, reviews: 1890, badge: 'POPULAR', image: photo('photo-1608043152269-423dbba4e7e1'), description: 'Room-filling audio for music, podcasts and a connected home experience.' },
  { id: 'p08', name: 'Volt Mechanical Keyboard', category: 'Accessories', brand: 'Volt', price: 8999, oldPrice: 10999, rating: 4.7, reviews: 870, image: photo('photo-1587829741301-dc798b83add3'), description: 'A compact mechanical keyboard with tactile feedback and a clean, durable finish.' },
  { id: 'p09', name: 'Nova Tab 11', category: 'Electronics', brand: 'Nova', price: 34999, oldPrice: 39999, rating: 4.7, reviews: 733, image: photo('photo-1544244015-0df4b3ffc6b0'), description: 'A vivid tablet for streaming, reading, sketching and focused work on the move.' },
  { id: 'p10', name: 'Volt 20,000mAh Power Bank', category: 'Accessories', brand: 'Volt', price: 3999, oldPrice: 5499, rating: 4.6, reviews: 5210, badge: 'VALUE PICK', image: photo('photo-1609592806596-b43bada8aee2'), description: 'High-capacity portable power with fast USB-C charging for your everyday devices.' },
  { id: 'p11', name: 'Kairo Smart Air Purifier', category: 'Home Appliances', brand: 'Kairo', price: 18999, oldPrice: 22999, rating: 4.5, reviews: 516, image: photo('photo-1585771724684-38269d6639fd'), description: 'Quiet, intelligent air care with simple controls and a compact home-friendly design.' },
  { id: 'p12', name: 'Sonara True Wireless Buds', category: 'Audio', brand: 'Sonara', price: 6999, oldPrice: 8999, rating: 4.6, reviews: 1660, image: photo('photo-1606220945770-b5b6c2c55bf1'), description: 'Pocket-sized true wireless earbuds with clear calls and a comfortable secure fit.' },
]

const categories = [
  { name: 'Smartphones', icon: Smartphone, detail: 'Flagship phones & essentials' },
  { name: 'Laptops', icon: Laptop, detail: 'Power for work and play' },
  { name: 'Audio', icon: Headphones, detail: 'Sound without compromise' },
  { name: 'Smart Watches', icon: Watch, detail: 'Smarter everyday living' },
  { name: 'Gaming', icon: Gamepad2, detail: 'Gear up and play' },
  { name: 'Electronics', icon: Camera, detail: 'Discover what’s next' },
  { name: 'Home Appliances', icon: Home, detail: 'Comfort meets technology' },
  { name: 'Accessories', icon: Speaker, detail: 'The finishing touches' },
]

const money = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)

const API_BASE = (import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:4000').replace(/\/$/, '') + '/api'

function App() {
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('featured')
  const [cart, setCart] = useState<Record<string, number>>(() => {
    try {
      const saved = window.localStorage.getItem('sameedops-cart')
      return saved ? (JSON.parse(saved) as Record<string, number>) : {}
    } catch {
      return {}
    }
  })
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('sameedops-wishlist')
      return saved ? (JSON.parse(saved) as string[]) : []
    } catch {
      return []
    }
  })
  const [cartOpen, setCartOpen] = useState(false)
  const [fullCartOpen, setFullCartOpen] = useState(false)
  const [fullWishlistOpen, setFullWishlistOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [accountInitialPage, setAccountInitialPage] = useState<AccountPage>('login')
  const [fullShopOpen, setFullShopOpen] = useState(false)
  const [shopBrands, setShopBrands] = useState<string[]>([])
  const [shopMaxPrice, setShopMaxPrice] = useState(150000)
  const [shopMinRating, setShopMinRating] = useState('all')
  const [shopPage, setShopPage] = useState(1)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [selected, setSelected] = useState<Product | null>(null)
  const [selectedQty, setSelectedQty] = useState(1)
  const [toast, setToast] = useState('')

  useEffect(() => {
    let active = true
    async function loadProducts() {
      try {
        const response = await fetch(API_BASE + '/products')
        if (!response.ok) throw new Error('Product Service returned HTTP ' + response.status)
        const data = await response.json() as { products?: Product[] }
        if (active && Array.isArray(data.products)) setProducts(data.products)
      } catch (error) {
        console.error('[storefront] using the bundled catalogue fallback:', error)
      }
    }
    void loadProducts()
    return () => { active = false }
  }, [])

  const cartItems = useMemo(
    () => products.filter((p) => cart[p.id]).map((p) => ({ ...p, quantity: cart[p.id] })),
    [cart],
  )
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0)

  useEffect(() => {
    window.localStorage.setItem('sameedops-wishlist', JSON.stringify(wishlist))
  }, [wishlist])

  useEffect(() => {
    window.localStorage.setItem('sameedops-cart', JSON.stringify(cart))
  }, [cart])

  const wishlistProducts = products.filter((product) => wishlist.includes(product.id))
  const cartTotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)


  const brandOptions = Array.from(new Set(products.map((p) => p.brand))).sort()
  const shopProducts = useMemo(() => {
    let result = products.filter((p) =>
      (category === 'All' || p.category === category) &&
      (p.name + ' ' + p.brand + ' ' + p.category).toLowerCase().includes(search.toLowerCase()) &&
      (shopBrands.length === 0 || shopBrands.includes(p.brand)) &&
      p.price <= shopMaxPrice &&
      (shopMinRating === 'all' || p.rating >= Number(shopMinRating))
    )
    if (sort === 'price-low') result = [...result].sort((a, b) => a.price - b.price)
    if (sort === 'price-high') result = [...result].sort((a, b) => b.price - a.price)
    if (sort === 'rating') result = [...result].sort((a, b) => b.rating - a.rating)
    if (sort === 'popular') result = [...result].sort((a, b) => b.reviews - a.reviews)
    return result
  }, [category, search, shopBrands, shopMaxPrice, shopMinRating, sort])

  const shopPageSize = 6
  const shopPageCount = Math.max(1, Math.ceil(shopProducts.length / shopPageSize))
  const currentShopPage = Math.min(shopPage, shopPageCount)
  const paginatedShopProducts = shopProducts.slice(
    (currentShopPage - 1) * shopPageSize,
    currentShopPage * shopPageSize
  )

  const visibleProducts = useMemo(() => {
    let result = products.filter((p) =>
      (category === 'All' || p.category === category) &&
      (p.name + ' ' + p.brand + ' ' + p.category).toLowerCase().includes(search.toLowerCase())
    )
    if (sort === 'price-low') result = [...result].sort((a, b) => a.price - b.price)
    if (sort === 'price-high') result = [...result].sort((a, b) => b.price - a.price)
    if (sort === 'rating') result = [...result].sort((a, b) => b.rating - a.rating)
    return result
  }, [category, search, sort])

  function notify(message: string) {
    setToast(message)
    window.setTimeout(() => setToast(''), 2400)
  }

  function openAccount(nextPage: AccountPage = 'login') {
    setAccountInitialPage(nextPage)
    setAccountOpen(true)
    setFullShopOpen(false)
    setFullCartOpen(false)
    setFullWishlistOpen(false)
    setCartOpen(false)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openProduct(product: Product) {
    setSelectedQty(1)
    setSelected(product)
  }

  function addToCart(product: Product, quantity = 1) {
    setCart((current) => ({
      ...current,
      [product.id]: Math.min(10, (current[product.id] || 0) + quantity),
    }))
    notify(product.name + ' added to your cart')
  }

  function changeQuantity(id: string, delta: number) {
    setCart((current) => {
      const next = (current[id] || 0) + delta
      const updated = { ...current }
      if (next <= 0) delete updated[id]
      else updated[id] = Math.min(10, next)
      return updated
    })
  }

  function toggleWishlist(id: string) {
    const exists = wishlist.includes(id)
    setWishlist((current) => exists ? current.filter((item) => item !== id) : [...current, id])
    notify(exists ? 'Removed from wishlist' : 'Saved to your wishlist')
  }

  function openWishlist() {
    setAccountOpen(false)
    setFullWishlistOpen(true)
    setFullShopOpen(false)
    setFullCartOpen(false)
    setCartOpen(false)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function goToProducts(nextCategory = 'All') {
    setCategory(nextCategory)
    setShopPage(1)
    setMobileOpen(false)
    setFullCartOpen(false)
    setFullWishlistOpen(false)
    setAccountOpen(false)
    setFullShopOpen(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function goHome() {
    setAccountOpen(false)
    setFullShopOpen(false)
    setFullCartOpen(false)
    setFullWishlistOpen(false)
    setCategory('All')
    setSearch('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function toggleShopBrand(brand: string) {
    setShopPage(1)
    setShopBrands((current) =>
      current.includes(brand)
        ? current.filter((item) => item !== brand)
        : [...current, brand]
    )
  }

  function clearShopFilters() {
    setCategory('All')
    setSearch('')
    setShopBrands([])
    setShopMaxPrice(150000)
    setShopMinRating('all')
    setSort('featured')
    setShopPage(1)
  }

  return (
    <div className="storefront">
      <div className="announcement">
        <span><Truck size={15} /> Free shipping on eligible orders over ₹4,999</span>
        <span className="announcement-center"><Zap size={14} /> Exclusive technology deals — save up to 30%</span>
        <span className="announcement-right">Customer support · 24/7</span>
      </div>

      <header className="site-header">
        <a className="brand" href="#" onClick={() => { setCategory('All'); setSearch('') }}>
          <span className="brand-mark">S</span>
          <span>Sameed<span className="brand-blue">Ops</span></span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <button className={!fullShopOpen && !fullCartOpen ? 'active' : ''} onClick={goHome}>Home</button>
          <button className={fullShopOpen ? 'active' : ''} onClick={() => goToProducts('All')}>Shop</button>
          <button onClick={() => goToProducts('All')}>Categories</button>
          <button onClick={() => goToProducts('All')}>Deals</button>
          <button onClick={goHome}>About</button>
        </nav>
        <form className="search-box" onSubmit={(e) => { e.preventDefault(); goToProducts() }}>
          <Search size={18} />
          <input value={search} onChange={(e) => { setSearch(e.target.value); if (e.target.value) setCategory('All') }} placeholder="Search phones, laptops, audio..." aria-label="Search products" />
          <button type="submit">Search</button>
        </form>
        <div className="header-actions">
          <button className="icon-button account-button" aria-label="Open customer account" onClick={() => openAccount('login')}><CircleUserRound /></button>
          <button className="icon-button wishlist-header" aria-label="Open wishlist" onClick={openWishlist}><Heart />{wishlist.length > 0 && <i>{wishlist.length}</i>}</button>
          <button className="icon-button cart-header" aria-label="Open cart" onClick={() => setCartOpen(true)}><ShoppingBag />{cartCount > 0 && <i>{cartCount}</i>}</button>
          <button className="icon-button mobile-menu-button" aria-label="Toggle menu" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X /> : <Menu />}</button>
        </div>
        {mobileOpen && <div className="mobile-menu"><a href="#products" onClick={() => goToProducts()}>Shop all products</a>{categories.map((c) => <button key={c.name} onClick={() => goToProducts(c.name)}>{c.name}</button>)}<button onClick={() => openAccount('login')}>My account</button></div>}
      </header>

      <main>

        {accountOpen ? (
          <AccountPortal
            initialPage={accountInitialPage}
            cartItems={cartItems.map((item) => ({
              id: item.id,
              name: item.name,
              image: item.image,
              price: item.price,
              quantity: item.quantity,
              brand: item.brand,
              category: item.category,
            }))}
            cartSubtotal={cartTotal}
            onClearCart={() => setCart({})}
            onContinueShopping={() => { setAccountOpen(false); goHome() }}
            onToast={notify}
          />
        ) : fullWishlistOpen ? (
          <section className="wishlist-page section-shell">
            <div className="wishlist-page-breadcrumb">
              <button onClick={goHome}>Home</button>
              <ChevronRight size={13} />
              <span>Wishlist</span>
            </div>
            <div className="wishlist-page-heading">
              <div>
                <span className="section-kicker">YOUR SAVED COLLECTION</span>
                <h1>Wishlist</h1>
                <p>Keep the products you love close, and add them to your cart whenever you're ready.</p>
              </div>
              <div className="wishlist-count-card">
                <Heart size={19} />
                <strong>{wishlistProducts.length}</strong>
                <span>saved item{wishlistProducts.length === 1 ? '' : 's'}</span>
              </div>
            </div>

            {wishlistProducts.length > 0 ? (
              <div className="wishlist-grid">
                {wishlistProducts.map((p) => {
                  const discount = Math.round((1 - p.price / p.oldPrice) * 100)
                  return (
                    <article className="product-card wishlist-product-card" key={p.id}>
                      <div className="product-image-wrap" onClick={() => openProduct(p)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && openProduct(p)}>
                        {p.badge && <span className="product-badge">{p.badge}</span>}
                        <button className="wish-button wished" aria-label={'Remove ' + p.name + ' from wishlist'} onClick={(e) => { e.stopPropagation(); toggleWishlist(p.id) }}><Heart size={17} fill="currentColor" /></button>
                        <img src={p.image} alt={p.name} loading="lazy" />
                        <span className="quick-view">View details <ArrowRight size={14} /></span>
                      </div>
                      <div className="product-info">
                        <span className="product-brand">{p.brand} · {p.category}</span>
                        <button className="product-name" onClick={() => openProduct(p)}>{p.name}</button>
                        <div className="product-rating"><span><Star size={13} fill="currentColor" /> {p.rating.toFixed(1)}</span><small>({p.reviews.toLocaleString('en-IN')} reviews)</small></div>
                        <div className="product-price-row"><strong>{money(p.price)}</strong><del>{money(p.oldPrice)}</del><span>{discount}% off</span></div>
                        <div className="wishlist-product-actions">
                          <button className="add-button" onClick={() => addToCart(p)}><Plus size={16} /> Add to cart</button>
                          <button className="wishlist-remove-button" onClick={() => toggleWishlist(p.id)} aria-label={'Remove ' + p.name}><Trash2 size={15} /></button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="wishlist-empty">
                <span><Heart size={30} /></span>
                <h2>Your wishlist is waiting</h2>
                <p>Tap the heart on any product to save it here for later.</p>
                <button className="button-primary" onClick={() => goToProducts('All')}>Explore products <ArrowRight size={16} /></button>
              </div>
            )}

            <div className="wishlist-footer-note">
              <ShieldCheck size={15} />
              Saved items are stored in this browser on this device. Account syncing will be added with the User Service.
            </div>
          </section>
        ) : fullShopOpen ? (
          <section className="shop-page section-shell">
            <div className="shop-page-breadcrumb"><button onClick={goHome}>Home</button><ChevronRight size={13} /><span>Shop</span>{category !== 'All' && <><ChevronRight size={13} /><strong>{category}</strong></>}</div>
            <div className="shop-page-hero">
              <div><span className="section-kicker">THE SAMEEDOPS COLLECTION</span><h1>Find your next favorite.</h1><p>Explore thoughtfully selected technology for work, play and everything in between.</p></div>
              <div className="shop-page-hero-stat"><strong>12</strong><span>Curated products<br />in our demo catalogue</span></div>
            </div>

            <div className="shop-layout">
              <aside className="shop-filters">
                <div className="shop-filter-heading"><h2>Filters</h2><button onClick={clearShopFilters}>Clear all</button></div>
                <div className="shop-filter-group">
                  <h3>Categories</h3>
                  <div className="shop-category-options">
                    <button className={category === 'All' ? 'selected' : ''} onClick={() => { setCategory('All'); setShopPage(1) }}>All products <span>{products.length}</span></button>
                    {categories.map((item) => <button key={item.name} className={category === item.name ? 'selected' : ''} onClick={() => { setCategory(item.name); setShopPage(1) }}>{item.name}<span>{products.filter((p) => p.category === item.name).length}</span></button>)}
                  </div>
                </div>
                <div className="shop-filter-group">
                  <h3>Brand</h3>
                  <div className="shop-checkbox-list">
                    {brandOptions.map((brand) => <label key={brand}><input type="checkbox" checked={shopBrands.includes(brand)} onChange={() => toggleShopBrand(brand)} /><span>{brand}</span><small>{products.filter((p) => p.brand === brand).length}</small></label>)}
                  </div>
                </div>
                <div className="shop-filter-group">
                  <div className="shop-filter-label"><h3>Maximum price</h3><strong>{money(shopMaxPrice)}</strong></div>
                  <input className="shop-price-range" type="range" min="3000" max="150000" step="1000" value={shopMaxPrice} onChange={(e) => { setShopMaxPrice(Number(e.target.value)); setShopPage(1) }} aria-label="Maximum product price" />
                  <div className="shop-range-labels"><span>{money(3000)}</span><span>{money(150000)}</span></div>
                </div>
                <div className="shop-filter-group">
                  <h3>Customer rating</h3>
                  <select className="shop-rating-select" value={shopMinRating} onChange={(e) => { setShopMinRating(e.target.value); setShopPage(1) }}>
                    <option value="all">All ratings</option>
                    <option value="4">4 stars & above</option>
                    <option value="4.5">4.5 stars & above</option>
                    <option value="4.7">4.7 stars & above</option>
                  </select>
                </div>
                <div className="shop-filter-note"><ShieldCheck size={15} /><span>Filters apply to the demonstration product catalogue.</span></div>
              </aside>

              <div className="shop-results">
                <div className="shop-results-heading">
                  <div><span className="section-kicker">BROWSE & DISCOVER</span><h2>{category === 'All' ? 'All products' : category}</h2><p>{shopProducts.length} matching product{shopProducts.length === 1 ? '' : 's'}</p></div>
                  <label className="sort-control"><SlidersHorizontal size={16} /><span>Sort</span><select value={sort} onChange={(e) => { setSort(e.target.value); setShopPage(1) }}><option value="featured">Featured</option><option value="popular">Most popular</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="rating">Top rated</option></select><ChevronDown size={14} /></label>
                </div>
                <div className="shop-active-filters">
                  {category !== 'All' && <button onClick={() => { setCategory('All'); setShopPage(1) }}>{category} <X size={12} /></button>}
                  {shopBrands.map((brand) => <button key={brand} onClick={() => toggleShopBrand(brand)}>{brand} <X size={12} /></button>)}
                  {search && <button onClick={() => { setSearch(''); setShopPage(1) }}>Search: {search} <X size={12} /></button>}
                  {(category !== 'All' || shopBrands.length > 0 || search || shopMaxPrice < 150000 || shopMinRating !== 'all') && <button className="clear-active-filters" onClick={clearShopFilters}>Clear filters</button>}
                </div>
                {paginatedShopProducts.length > 0 ? (
                  <>
                    <div className="shop-product-grid">
                      {paginatedShopProducts.map((p) => {
                        const discount = Math.round((1 - p.price / p.oldPrice) * 100)
                        const wished = wishlist.includes(p.id)
                        return <article className="product-card" key={p.id}>
                          <div className="product-image-wrap" onClick={() => openProduct(p)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && openProduct(p)}>
                            {p.badge && <span className="product-badge">{p.badge}</span>}
                            <button className={'wish-button' + (wished ? ' wished' : '')} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'} onClick={(e) => { e.stopPropagation(); toggleWishlist(p.id) }}><Heart size={17} fill={wished ? 'currentColor' : 'none'} /></button>
                            <img src={p.image} alt={p.name} loading="lazy" />
                            <span className="quick-view">View details <ArrowRight size={14} /></span>
                          </div>
                          <div className="product-info">
                            <span className="product-brand">{p.brand} · {p.category}</span>
                            <button className="product-name" onClick={() => openProduct(p)}>{p.name}</button>
                            <div className="product-rating"><span><Star size={13} fill="currentColor" /> {p.rating.toFixed(1)}</span><small>({p.reviews.toLocaleString('en-IN')} reviews)</small></div>
                            <div className="product-price-row"><strong>{money(p.price)}</strong><del>{money(p.oldPrice)}</del><span>{discount}% off</span></div>
                            <button className="add-button" onClick={() => addToCart(p)}><Plus size={16} /> Add to cart</button>
                          </div>
                        </article>
                      })}
                    </div>
                    <div className="shop-pagination">
                      <span>Showing {(currentShopPage - 1) * shopPageSize + 1}–{Math.min(currentShopPage * shopPageSize, shopProducts.length)} of {shopProducts.length}</span>
                      <div><button disabled={currentShopPage === 1} onClick={() => { setShopPage((p) => Math.max(1, p - 1)); window.scrollTo({top: 0, behavior: 'smooth'}) }}>Previous</button>{Array.from({length: shopPageCount}, (_, index) => index + 1).map((page) => <button key={page} className={currentShopPage === page ? 'page-active' : ''} onClick={() => { setShopPage(page); window.scrollTo({top: 0, behavior: 'smooth'}) }}>{page}</button>)}<button disabled={currentShopPage === shopPageCount} onClick={() => { setShopPage((p) => Math.min(shopPageCount, p + 1)); window.scrollTo({top: 0, behavior: 'smooth'}) }}>Next</button></div>
                    </div>
                  </>
                ) : (
                  <div className="empty-state"><Search size={30} /><h3>No matching products</h3><p>Try changing your category, brand or price filters.</p><button className="button-primary" onClick={clearShopFilters}>Clear all filters</button></div>
                )}
              </div>
            </div>
          </section>
        ) : fullCartOpen ? (
          <section className="cart-page section-shell">
            <div className="cart-page-heading">
              <div>
                <span className="section-kicker">YOUR SELECTION</span>
                <h1>Shopping cart</h1>
                <p>Review your items before continuing.</p>
              </div>
              <button className="text-link" onClick={() => setFullCartOpen(false)}>Continue shopping <ArrowRight size={16} /></button>
            </div>
            {cartItems.length === 0 ? (
              <div className="cart-page-empty">
                <ShoppingBag size={42} />
                <h2>Your cart is empty</h2>
                <p>Explore the collection and add something you love.</p>
                <button className="button-primary" onClick={() => setFullCartOpen(false)}>Explore products <ArrowRight size={16} /></button>
              </div>
            ) : (
              <div className="cart-page-layout">
                <div className="cart-page-items">
                  <div className="cart-page-items-head"><strong>Your items ({cartCount})</strong><span>Price</span></div>
                  {cartItems.map((item) => (
                    <article className="cart-page-item" key={item.id}>
                      <img src={item.image} alt={item.name} />
                      <div className="cart-page-item-info">
                        <span className="product-brand">{item.brand} · {item.category}</span>
                        <h3>{item.name}</h3>
                        <p className="cart-availability"><Check size={13} /> Available in demo catalogue</p>
                        <div className="cart-page-controls">
                          <div className="quantity-control">
                            <button aria-label={`Decrease ${item.name} quantity`} onClick={() => changeQuantity(item.id, -1)}><Minus size={13} /></button>
                            <b>{item.quantity}</b>
                            <button aria-label={`Increase ${item.name} quantity`} onClick={() => changeQuantity(item.id, 1)}><Plus size={13} /></button>
                          </div>
                          <button className="cart-remove-button" onClick={() => changeQuantity(item.id, -item.quantity)}><Trash2 size={14} /> Remove</button>
                        </div>
                      </div>
                      <strong className="cart-page-line-price">{money(item.price * item.quantity)}</strong>
                    </article>
                  ))}
                </div>
                <aside className="cart-summary">
                  <span className="section-kicker">ORDER SUMMARY</span>
                  <h2>Summary</h2>
                  <div><span>Subtotal</span><strong>{money(cartTotal)}</strong></div>
                  <div><span>Standard delivery</span><strong>{cartTotal >= 4999 ? 'FREE' : money(199)}</strong></div>
                  <p className="shipping-hint">{cartTotal >= 4999 ? 'You qualify for free standard delivery.' : 'Add ' + money(4999 - cartTotal) + ' more for free standard delivery.'}</p>
                  <div className="cart-summary-total"><span>Estimated total</span><strong>{money(cartTotal + (cartTotal >= 4999 ? 0 : 199))}</strong></div>
                  <small>Final taxes and delivery options will be shown in a future checkout step.</small>
                  <button className="button-primary cart-checkout-button" onClick={() => openAccount('checkout')}>Continue to checkout <ArrowRight size={17} /></button>
                  <button className="continue-button" onClick={() => setFullCartOpen(false)}>Continue shopping</button>
                  <div className="cart-safe-note"><ShieldCheck size={15} /> Demo storefront · no live payment processing</div>
                </aside>
              </div>
            )}
          </section>
        ) : (
          <>

        <section className="hero-wrap">
          <div className="hero">
            <img className="hero-image" src={photo('photo-1519389950473-47ba0277781c', 1800)} alt="Modern technology workspace with premium devices" />
            <div className="hero-shade" />
            <div className="hero-content">
              <span className="eyebrow"><Sparkles size={14} /> THE SAMEEDOPS EXPERIENCE</span>
              <h1>Upgrade Your World with <em>Smarter Technology.</em></h1>
              <p>Discover thoughtfully selected electronics, smart devices and everyday technology — made to move with you.</p>
              <div className="hero-buttons">
                <button className="button-primary" onClick={() => goToProducts()}>Shop now <ArrowRight size={17} /></button>
                <button className="button-ghost" onClick={() => document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' })}>Explore categories</button>
              </div>
              <div className="hero-trust">
                <span><ShieldCheck /> Trusted shopping</span>
                <span><Truck /> Convenient delivery</span>
                <span><PackageCheck /> Quality selection</span>
              </div>
            </div>
            <div className="hero-offer"><small>FEATURED OFFER</small><strong>Up to 30% off</strong><span>Selected technology</span></div>
          </div>
        </section>

        <section className="category-section section-shell" id="categories">
          <div className="section-heading">
            <div><span className="section-kicker">FIND YOUR NEXT FAVORITE</span><h2>Shop by category</h2><p>Explore technology for every part of your day.</p></div>
            <button className="text-link" onClick={() => goToProducts()}>View all categories <ArrowRight size={16} /></button>
          </div>
          <div className="category-grid">
            {categories.map(({ name, icon: Icon, detail }) => (
              <button className={'category-card' + (category === name ? ' category-selected' : '')} key={name} onClick={() => goToProducts(name)}>
                <span className="category-icon"><Icon /></span><span className="category-copy"><strong>{name}</strong><small>{detail}</small></span><ChevronRight className="category-arrow" size={17} />
              </button>
            ))}
          </div>
        </section>

        <section className="products-section section-shell" id="products">
          <div className="section-heading products-heading">
            <div><span className="section-kicker">CURATED FOR YOU</span><h2>{category === 'All' ? 'Trending products' : category}</h2><p>Thoughtful picks, trusted quality and technology worth getting excited about.</p></div>
            <label className="sort-control"><SlidersHorizontal size={16} /><span>Sort by</span><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="rating">Top rated</option></select><ChevronDown size={14} /></label>
          </div>
          <div className="filter-row">
            {['All', ...categories.map((c) => c.name)].map((name) => <button key={name} className={'filter-chip' + (category === name ? ' filter-active' : '')} onClick={() => setCategory(name)}>{name}</button>)}
            {search && <button className="clear-filter" onClick={() => setSearch('')}>Clear search <X size={13} /></button>}
          </div>
          {visibleProducts.length ? (
            <div className="product-grid">
              {visibleProducts.map((p) => {
                const discount = Math.round((1 - p.price / p.oldPrice) * 100)
                const wished = wishlist.includes(p.id)
                return <article className="product-card" key={p.id}>
                  <div className="product-image-wrap" onClick={() => openProduct(p)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && openProduct(p)}>
                    {p.badge && <span className="product-badge">{p.badge}</span>}
                    <button className={'wish-button' + (wished ? ' wished' : '')} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'} onClick={(e) => { e.stopPropagation(); toggleWishlist(p.id) }}><Heart size={17} fill={wished ? 'currentColor' : 'none'} /></button>
                    <img src={p.image} alt={p.name} loading="lazy" />
                    <span className="quick-view">Quick view <ArrowRight size={14} /></span>
                  </div>
                  <div className="product-info">
                    <span className="product-brand">{p.brand} · {p.category}</span>
                    <button className="product-name" onClick={() => setSelected(p)}>{p.name}</button>
                    <div className="product-rating"><span><Star size={13} fill="currentColor" /> {p.rating.toFixed(1)}</span><small>({p.reviews.toLocaleString('en-IN')} reviews)</small></div>
                    <div className="product-price-row"><strong>{money(p.price)}</strong><del>{money(p.oldPrice)}</del><span>{discount}% off</span></div>
                    <button className="add-button" onClick={() => addToCart(p)}><Plus size={16} /> Add to cart</button>
                  </div>
                </article>
              })}
            </div>
          ) : <div className="empty-state"><Search size={30} /><h3>No products found</h3><p>Try another keyword or choose a different category.</p><button className="button-primary" onClick={() => { setSearch(''); setCategory('All') }}>Clear filters</button></div>}
        </section>

        <section className="promo-section section-shell" id="deals">
          <div className="promo-main"><img src={photo('photo-1592899677977-9c10ca588bbd', 1200)} alt="Premium smartphone" loading="lazy" /><div className="promo-overlay" /><div className="promo-copy"><span>SMARTPHONE SPOTLIGHT</span><h2>A brighter way<br />to stay connected.</h2><p>Explore selected smartphones and everyday essentials.</p><button onClick={() => goToProducts('Smartphones')}>Shop smartphones <ArrowRight size={16} /></button></div></div>
          <div className="promo-stack">
            <div className="promo-small promo-laptop"><img src={photo('photo-1496181133206-80ce9b88a853', 900)} alt="Laptop collection" loading="lazy" /><div><span>THE LAPTOP EDIT</span><h3>Power through<br />what’s next.</h3><button onClick={() => goToProducts('Laptops')}>Explore laptops <ArrowRight size={14} /></button></div></div>
            <div className="promo-small promo-audio"><img src={photo('photo-1505740420928-5e560c06d30e', 900)} alt="Audio collection" loading="lazy" /><div><span>PREMIUM AUDIO</span><h3>Find your<br />own frequency.</h3><button onClick={() => goToProducts('Audio')}>Shop audio <ArrowRight size={14} /></button></div></div>
          </div>
        </section>

        <section className="benefit-section section-shell" id="about">
          <div className="section-heading centered"><div><span className="section-kicker">THE DETAILS MATTER</span><h2>A smarter way to shop</h2><p>Great technology deserves a great shopping experience.</p></div></div>
          <div className="benefit-grid">
            <div><span><ShieldCheck /></span><strong>Shop with confidence</strong><p>Clear product information and a customer-first experience.</p></div>
            <div><span><Truck /></span><strong>Delivery that works for you</strong><p>Convenient delivery options and order updates.</p></div>
            <div><span><Headphones /></span><strong>Here when you need us</strong><p>Helpful support for questions before and after purchase.</p></div>
          </div>
        </section>

        <section className="newsletter-section">
          <div className="newsletter-inner"><div><span className="section-kicker">THE LATEST FROM SAMEEDOPS</span><h2>Good tech news.<br /><em>Delivered to your inbox.</em></h2><p>Sign up for product launches, curated picks and occasional offers.</p></div><form onSubmit={(e) => { e.preventDefault(); notify('Thanks for subscribing to SameedOps updates'); (e.currentTarget as HTMLFormElement).reset() }}><Mail size={19} /><input type="email" placeholder="Enter your email address" required aria-label="Email address" /><button type="submit">Subscribe <ArrowRight size={16} /></button></form></div>
        </section>

          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-main"><div className="footer-brand"><a className="brand" href="#"><span className="brand-mark">S</span><span>Sameed<span className="brand-blue">Ops</span></span></a><p>Discover technology that helps you work, create and live better.</p><div className="footer-social"><span>in</span><span>f</span><span>◎</span></div></div><div><strong>Explore</strong><a href="#products">Shop all</a><a href="#categories">Categories</a><a href="#deals">Featured deals</a></div><div><strong>Customer care</strong><a href="#about">Why SameedOps</a><a href="mailto:support@sameedops.example">Contact support</a><a href="#about">Shipping information</a></div><div><strong>My account</strong><button onClick={() => openAccount('login')}>Sign in</button><button onClick={() => setCartOpen(true)}>Shopping cart</button><button onClick={openWishlist}>Wishlist</button></div></div>
        <div className="footer-bottom"><span>© 2026 SameedOps. Built with modern technology.</span><span>Demo storefront · No live payments</span></div>
      </footer>

      {cartOpen && <div className="drawer-backdrop" onClick={() => setCartOpen(false)}><aside className="cart-drawer" onClick={(e) => e.stopPropagation()}><div className="drawer-head"><div><span className="section-kicker">YOUR SELECTION</span><h2>Shopping cart <small>({cartCount})</small></h2></div><button className="icon-button" aria-label="Close cart" onClick={() => setCartOpen(false)}><X /></button></div>{cartItems.length ? <><div className="cart-lines">{cartItems.map((item) => <div className="cart-line" key={item.id}><img src={item.image} alt={item.name} /><div className="cart-line-info"><strong>{item.name}</strong><span>{money(item.price)}</span><div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => changeQuantity(item.id, -1)}><Minus size={13} /></button><b>{item.quantity}</b><button aria-label="Increase quantity" onClick={() => changeQuantity(item.id, 1)}><Plus size={13} /></button></div></div><button className="remove-line" aria-label="Remove item" onClick={() => changeQuantity(item.id, -item.quantity)}><Trash2 size={16} /></button></div>)}</div><div className="drawer-total"><div><span>Subtotal</span><strong>{money(cartTotal)}</strong></div><small>Shipping and taxes are calculated at checkout.</small><button className="button-primary checkout-button" onClick={() => openAccount('checkout')}>Continue to checkout <ArrowRight size={17} /></button><button className="continue-button" onClick={() => { setCartOpen(false); setFullCartOpen(true) }}>View full cart</button><button className="continue-button" onClick={() => setCartOpen(false)}>Continue shopping</button></div></> : <div className="cart-empty"><ShoppingBag size={42} /><h3>Your cart is waiting</h3><p>Add something you love and it will appear here.</p><button className="button-primary" onClick={() => setCartOpen(false)}>Explore products</button></div>}</aside></div>}

      {selected && (
        <div className="product-detail-overlay">
          <div className="product-detail-topbar">
            <div className="product-detail-breadcrumb">
              <button onClick={() => setSelected(null)}>Home</button>
              <ChevronRight size={14} />
              <button onClick={() => { setSelected(null); goToProducts(selected.category) }}>{selected.category}</button>
              <ChevronRight size={14} />
              <span>{selected.name}</span>
            </div>
            <button className="icon-button" aria-label="Close product details" onClick={() => setSelected(null)}><X /></button>
          </div>

          <section className="product-detail-layout">
            <div className="product-detail-gallery">
              <div className="product-detail-main-image">
                {selected.badge && <span className="product-badge">{selected.badge}</span>}
                <img src={selected.image} alt={selected.name} />
              </div>
              <div className="product-image-caption">
                <span><ShieldCheck size={15} /> Product catalogue preview</span>
                <span>Images are illustrative</span>
              </div>
            </div>

            <div className="product-detail-info">
              <span className="section-kicker">{selected.brand} · {selected.category}</span>
              <h1>{selected.name}</h1>
              <div className="product-detail-rating">
                <span><Star size={16} fill="currentColor" /> {selected.rating.toFixed(1)}</span>
                <span>{selected.reviews.toLocaleString('en-IN')} customer ratings</span>
                <span className="rating-verified">Catalogue rating</span>
              </div>

              <p className="product-detail-description">{selected.description}</p>

              <div className="product-detail-price">
                <strong>{money(selected.price)}</strong>
                <del>{money(selected.oldPrice)}</del>
                <span>{Math.round((1 - selected.price / selected.oldPrice) * 100)}% off</span>
              </div>
              <p className="product-detail-tax">Displayed price in INR. Final pricing and availability require live catalogue integration.</p>

              <div className="product-detail-divider" />
              <div className="product-detail-quantity-row">
                <div>
                  <strong>Quantity</strong>
                  <small>Choose how many to add</small>
                </div>
                <div className="quantity-control detail-quantity">
                  <button aria-label="Decrease quantity" disabled={selectedQty <= 1} onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}><Minus size={14} /></button>
                  <b>{selectedQty}</b>
                  <button aria-label="Increase quantity" disabled={selectedQty >= 10} onClick={() => setSelectedQty((q) => Math.min(10, q + 1))}><Plus size={14} /></button>
                </div>
              </div>

              <div className="product-detail-actions">
                <button className="button-primary" onClick={() => { addToCart(selected, selectedQty); setSelected(null) }}>
                  <ShoppingBag size={17} /> Add {selectedQty} to cart
                </button>
                <button className={'detail-wishlist-button' + (wishlist.includes(selected.id) ? ' detail-wish-active' : '')} aria-pressed={wishlist.includes(selected.id)} onClick={() => toggleWishlist(selected.id)}>
                  <Heart size={17} fill={wishlist.includes(selected.id) ? 'currentColor' : 'none'} />
                  {wishlist.includes(selected.id) ? 'Saved to wishlist' : 'Add to wishlist'}
                </button>
              </div>

              <div className="product-detail-assurance">
                <div><Truck size={18} /><span><strong>Delivery options</strong><small>Shown during a future checkout step</small></span></div>
                <div><ShieldCheck size={18} /><span><strong>Demo storefront</strong><small>No payment or inventory verification</small></span></div>
                <div><PackageCheck size={18} /><span><strong>Product information</strong><small>Based on the current sample catalogue</small></span></div>
              </div>

              <div className="product-detail-overview">
                <h3>Product overview</h3>
                <p>{selected.description}</p>
                <dl>
                  <div><dt>Brand</dt><dd>{selected.brand}</dd></div>
                  <div><dt>Category</dt><dd>{selected.category}</dd></div>
                  <div><dt>Customer rating</dt><dd>{selected.rating.toFixed(1)} / 5</dd></div>
                  <div><dt>Catalogue reviews</dt><dd>{selected.reviews.toLocaleString('en-IN')}</dd></div>
                </dl>
              </div>
            </div>
          </section>

          <section className="product-detail-related">
            <div className="section-heading">
              <div><span className="section-kicker">KEEP EXPLORING</span><h2>More from the collection</h2></div>
              <button className="text-link" onClick={() => { setSelected(null); goToProducts(selected.category) }}>View category <ArrowRight size={16} /></button>
            </div>
            <div className="detail-related-grid">
              {products.filter((p) => p.category === selected.category && p.id !== selected.id).slice(0, 3).map((p) => (
                <button className="detail-related-card" key={p.id} onClick={() => openProduct(p)}>
                  <img src={p.image} alt={p.name} />
                  <span><strong>{p.name}</strong><small>{money(p.price)}</small></span>
                  <ChevronRight size={16} />
                </button>
              ))}
              {products.filter((p) => p.category === selected.category && p.id !== selected.id).length === 0 && (
                <p className="detail-no-related">Explore the full collection to discover more products.</p>
              )}
            </div>
          </section>
        </div>
      )}

      {toast && <div className="toast-message"><Check size={17} />{toast}</div>}
      <button className="floating-cart" aria-label="Open shopping cart" onClick={() => setCartOpen(true)}><ShoppingBag size={19} /><span>{cartCount}</span></button>
    </div>
  )
}

export default App
