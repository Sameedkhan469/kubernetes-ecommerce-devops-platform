import { useEffect, useState } from 'react'
import './account-portal.css'
import {
  ArrowLeft, ArrowRight, BadgeCheck, Bell, Box, Building2, CalendarDays,
  Check, ChevronRight, CircleUserRound, ClipboardList, CreditCard, FileText,
  Heart, Home, KeyRound, LayoutDashboard, LogOut, Mail, MapPin, Package,
  PackageCheck, Pencil, Plus, Settings, ShieldCheck, ShoppingBag, Store,
  Trash2, Truck, User, Users, Wallet, X
} from 'lucide-react'

export type AccountPage =
  | 'login'
  | 'register'
  | 'dashboard'
  | 'profile'
  | 'orders'
  | 'addresses'
  | 'checkout'
  | 'confirmation'
  | 'admin'

type Customer = {
  id: string
  name: string
  email: string
  phone: string
  joinedAt: string
}

type Address = {
  id: string
  label: string
  fullName: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  country: string
  postalCode: string
  isDefault: boolean
}

type OrderLine = {
  id: string
  name: string
  image: string
  price: number
  quantity: number
}

type DemoOrder = {
  id: string
  createdAt: string
  status: 'Placed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled'
  paymentMethod: string
  paymentStatus: string
  deliveryMethod: string
  address: Address
  lines: OrderLine[]
  subtotal: number
  shipping: number
  total: number
}

export type AccountCartItem = {
  id: string
  name: string
  image: string
  price: number
  quantity: number
  brand: string
  category: string
}

type Props = {
  initialPage: AccountPage
  cartItems: AccountCartItem[]
  cartSubtotal: number
  onClearCart: () => void
  onContinueShopping: () => void
  onToast: (message: string) => void
}

const ORDERS_KEY = 'sameedops-demo-orders'
const API_BASE = (import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:4000').replace(/\/$/, '') + '/api'

type ApiUser = {
  id: string
  fullName: string
  email: string
  phone: string | null
  role: string
  createdAt: string
}

type ApiAddress = {
  id: string
  label: string
  fullName: string
  phone: string
  addressLine1: string
  addressLine2: string | null
  city: string
  state: string
  postalCode: string
  country: string
  isDefault: boolean
  createdAt: string
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...init.headers,
    },
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`)
  }
  return data as T
}

function customerFromApi(value: ApiUser): Customer {
  return {
    id: value.id,
    name: value.fullName,
    email: value.email,
    phone: value.phone || '',
    joinedAt: value.createdAt,
  }
}

function addressFromApi(value: ApiAddress): Address {
  return {
    id: value.id,
    label: value.label,
    fullName: value.fullName,
    phone: value.phone,
    line1: value.addressLine1,
    line2: value.addressLine2 || '',
    city: value.city,
    state: value.state,
    country: value.country,
    postalCode: value.postalCode,
    isDefault: value.isDefault,
  }
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const value = window.localStorage.getItem(key)
    return value ? (JSON.parse(value) as T) : fallback
  } catch {
    return fallback
  }
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

const emptyAddress = (): Omit<Address, 'id'> => ({
  label: 'Home',
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  country: 'India',
  postalCode: '',
  isDefault: false,
})

export function AccountPortal({
  initialPage,
  cartItems,
  cartSubtotal,
  onClearCart,
  onContinueShopping,
  onToast,
}: Props) {
  const [users, setUsers] = useState<Customer[]>([])
  const [user, setUser] = useState<Customer | null>(null)
  const [page, setPage] = useState<AccountPage>(initialPage)
  const [addresses, setAddresses] = useState<Address[]>([])
  const [orders, setOrders] = useState<DemoOrder[]>(() => readStorage(ORDERS_KEY, []))
  const [sessionReady, setSessionReady] = useState(false)
  const [redirectToCheckout, setRedirectToCheckout] = useState(initialPage === 'checkout')
  const [message, setMessage] = useState('')
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' })
  const [addressForm, setAddressForm] = useState<Omit<Address, 'id'>>(emptyAddress())
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null)
  const [addressEditorOpen, setAddressEditorOpen] = useState(false)
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [deliveryMethod, setDeliveryMethod] = useState('standard')
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery')
  const [confirmedOrder, setConfirmedOrder] = useState<DemoOrder | null>(null)
  const [adminTab, setAdminTab] = useState<'overview' | 'orders' | 'products' | 'customers'>('overview')

  useEffect(() => window.localStorage.setItem(ORDERS_KEY, JSON.stringify(orders)), [orders])

  useEffect(() => {
    let active = true

    async function restoreServerSession() {
      try {
        const result = await apiRequest<{ user: ApiUser }>('/users/me')
        const restoredUser = customerFromApi(result.user)
        const addressResult = await apiRequest<{ addresses: ApiAddress[] }>('/users/addresses')
        if (!active) return

        setUser(restoredUser)
        setUsers([restoredUser])
        setProfileForm({ name: restoredUser.name, phone: restoredUser.phone })
        setAddresses(addressResult.addresses.map(addressFromApi))
        if (initialPage === 'login') setPage('dashboard')
      } catch {
        if (active) {
          setUser(null)
          setAddresses([])
        }
      } finally {
        if (active) setSessionReady(true)
      }
    }

    void restoreServerSession()
    return () => { active = false }
  }, [initialPage])

  useEffect(() => {
    if (user) setProfileForm({ name: user.name, phone: user.phone })
  }, [user])

  async function reloadAddresses() {
    const result = await apiRequest<{ addresses: ApiAddress[] }>('/users/addresses')
    setAddresses(result.addresses.map(addressFromApi))
  }

  const activeAddress = addresses.find((address) => address.id === selectedAddressId)
    ?? addresses.find((address) => address.isDefault)
    ?? addresses[0]

  const shipping = cartSubtotal === 0
    ? 0
    : deliveryMethod === 'express'
      ? 399
      : deliveryMethod === 'next-day'
        ? 799
        : cartSubtotal >= 4999
          ? 0
          : 199

  const estimatedTotal = cartSubtotal + shipping
  const revenue = orders.reduce((total, order) => total + order.total, 0)
  const totalUnits = orders.reduce(
    (total, order) => total + order.lines.reduce((sum, line) => sum + line.quantity, 0),
    0,
  )

  function setError(text: string) {
    setMessage(text)
  }

  async function registerCustomer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    const name = registerForm.name.trim()
    const email = registerForm.email.trim().toLowerCase()
    if (!name || !email || !registerForm.phone.trim()) {
      setError('Please complete your name, email and phone number.')
      return
    }
    if (registerForm.password.length < 8) {
      setError('Use a password with at least 8 characters.')
      return
    }
    if (registerForm.password !== registerForm.confirm) {
      setError('The passwords do not match.')
      return
    }

    try {
      const result = await apiRequest<{ user: ApiUser }>('/users/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: name,
          email,
          phone: registerForm.phone.trim(),
          password: registerForm.password,
        }),
      })
      const customer = customerFromApi(result.user)
      setUsers((current) => [...current.filter((item) => item.id !== customer.id), customer])
      setUser(customer)
      await reloadAddresses()
      setRegisterForm({ name: '', email: '', phone: '', password: '', confirm: '' })
      setMessage('')
      setPage(redirectToCheckout ? 'checkout' : 'dashboard')
      onToast('Your account was created successfully.')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not create your account.')
    }
  }

  async function loginCustomer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    const email = loginForm.email.trim().toLowerCase()
    if (!email || !loginForm.password) {
      setError('Enter your registered email and password.')
      return
    }

    try {
      const result = await apiRequest<{ user: ApiUser }>('/users/login', {
        method: 'POST',
        body: JSON.stringify({ email, password: loginForm.password }),
      })
      const customer = customerFromApi(result.user)
      setUser(customer)
      setUsers((current) => [...current.filter((item) => item.id !== customer.id), customer])
      await reloadAddresses()
      setLoginForm({ email: '', password: '' })
      setPage(redirectToCheckout ? 'checkout' : 'dashboard')
      onToast('Login successful.')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not sign in.')
    }
  }

  async function logout() {
    try {
      await apiRequest<{ message: string }>('/users/logout', { method: 'POST' })
    } catch {
      // Clear local account state even if the session has already expired.
    }
    setUser(null)
    setAddresses([])
    setUsers([])
    setPage('login')
    setRedirectToCheckout(false)
    onToast('You have signed out.')
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    const name = profileForm.name.trim()
    if (!name) {
      setError('Name cannot be empty.')
      return
    }

    try {
      const result = await apiRequest<{ user: ApiUser }>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ fullName: name, phone: profileForm.phone.trim() || null }),
      })
      const updated = customerFromApi(result.user)
      setUser(updated)
      setUsers([updated])
      setMessage('')
      onToast('Profile updated in PostgreSQL.')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not update your profile.')
    }
  }

  function openNewAddress() {
    setAddressForm({
      ...emptyAddress(),
      fullName: user?.name ?? '',
      phone: user?.phone ?? '',
      isDefault: addresses.length === 0,
    })
    setEditingAddressId(null)
    setAddressEditorOpen(true)
    setMessage('')
  }

  function editAddress(address: Address) {
    const { id: _id, ...rest } = address
    setAddressForm(rest)
    setEditingAddressId(address.id)
    setAddressEditorOpen(true)
    setMessage('')
  }

  async function saveAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const required = [
      addressForm.fullName, addressForm.phone, addressForm.line1,
      addressForm.city, addressForm.state, addressForm.postalCode,
    ]
    if (required.some((value) => !value.trim())) {
      setError('Please complete all required address fields.')
      return
    }

    const payload = {
      label: addressForm.label,
      fullName: addressForm.fullName.trim(),
      phone: addressForm.phone.trim(),
      addressLine1: addressForm.line1.trim(),
      addressLine2: addressForm.line2.trim() || null,
      city: addressForm.city.trim(),
      state: addressForm.state.trim(),
      postalCode: addressForm.postalCode.trim(),
      country: addressForm.country || 'India',
      isDefault: addressForm.isDefault,
    }

    try {
      let saved: ApiAddress
      if (editingAddressId) {
        const result = await apiRequest<{ address: ApiAddress }>(`/users/addresses/${editingAddressId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        saved = result.address
      } else {
        const result = await apiRequest<{ address: ApiAddress }>('/users/addresses', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        saved = result.address
      }

      if (addressForm.isDefault && !saved.isDefault) {
        await apiRequest('/users/addresses/' + saved.id + '/default', { method: 'PATCH' })
      }
      await reloadAddresses()
      setSelectedAddressId(saved.id)
      setAddressEditorOpen(false)
      setEditingAddressId(null)
      setMessage('')
      onToast('Address saved to your account.')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not save this address.')
    }
  }

  async function removeAddress(id: string) {
    try {
      await apiRequest('/users/addresses/' + id, { method: 'DELETE' })
      await reloadAddresses()
      if (selectedAddressId === id) setSelectedAddressId('')
      onToast('Address removed.')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not remove this address.')
    }
  }

  async function makeDefaultAddress(id: string) {
    try {
      await apiRequest('/users/addresses/' + id + '/default', { method: 'PATCH' })
      await reloadAddresses()
      onToast('Default address updated.')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not update the default address.')
    }
  }

  function placeDemoOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    if (!user) {
      setRedirectToCheckout(true)
      setPage('login')
      return
    }
    if (cartItems.length === 0) {
      setError('Your cart is empty. Add a product before checkout.')
      return
    }
    if (!activeAddress) {
      setError('Please add a shipping address before placing your order.')
      setPage('addresses')
      return
    }

    const order: DemoOrder = {
      id: 'SOPS-' + Date.now().toString().slice(-8),
      createdAt: new Date().toISOString(),
      status: 'Placed',
      paymentMethod,
      paymentStatus: paymentMethod === 'Cash on Delivery'
        ? 'Due on delivery'
        : 'Pending — demo payment not processed',
      deliveryMethod: deliveryMethod === 'standard'
        ? 'Standard delivery'
        : deliveryMethod === 'express'
          ? 'Express delivery'
          : 'Next-day delivery',
      address: activeAddress,
      lines: cartItems.map((item) => ({
        id: item.id,
        name: item.name,
        image: item.image,
        price: item.price,
        quantity: item.quantity,
      })),
      subtotal: cartSubtotal,
      shipping,
      total: estimatedTotal,
    }
    setOrders((current) => [order, ...current])
    setConfirmedOrder(order)
    onClearCart()
    setPage('confirmation')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function continueToCheckout() {
    if (!user) {
      setRedirectToCheckout(true)
      setPage('login')
    } else if (cartItems.length === 0) {
      setMessage('Your cart is empty. Add products before checkout.')
    } else if (addresses.length === 0) {
      setPage('addresses')
      setMessage('Add a delivery address to continue with checkout.')
    } else {
      setPage('checkout')
      setMessage('')
    }
  }

  const menuItems: { id: AccountPage; label: string; icon: typeof User }[] = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'My profile', icon: User },
    { id: 'orders', label: 'My orders', icon: ClipboardList },
    { id: 'addresses', label: 'Saved addresses', icon: MapPin },
  ]

  return (
    <section className="account-portal">
      <div className="account-portal-top">
        <div className="account-portal-brand">
          <span className="brand-mark">S</span>
          <span>Sameed<span>Ops</span></span>
          <small>ACCOUNT CENTRE</small>
        </div>
        <div className="account-portal-top-actions">
          <span><ShieldCheck size={14} /> Server-managed account</span>
          <button onClick={onContinueShopping}><Store size={15} /> Back to store</button>
        </div>
      </div>

      {!sessionReady ? (
        <div className="account-empty-block"><p>Checking your account session...</p></div>
      ) : !user && page !== 'admin' ? (
        <div className="account-auth-wrap">
          <div className="account-auth-aside">
            <span className="section-kicker">WELCOME TO SAMEEDOPS</span>
            <h1>Your shopping,<br /><em>all in one place.</em></h1>
            <p>Manage your profile, keep addresses handy and follow your orders from one simple account space.</p>
            <div className="account-auth-benefits">
              <span><PackageCheck /> Track your orders</span>
              <span><MapPin /> Save delivery addresses</span>
              <span><Heart /> Keep your wishlist close</span>
            </div>
          </div>
          <div className="account-auth-card">
            <div className="account-auth-card-head">
              <span className="section-kicker">{page === 'register' ? 'CREATE YOUR ACCOUNT' : 'CUSTOMER ACCOUNT'}</span>
              <h2>{page === 'register' ? 'Create an account' : 'Welcome back'}</h2>
              <p>{page === 'register' ? 'Create your customer account.' : 'Sign in to your customer account.'}</p>
            </div>
            {message && <div className="account-alert"><X size={15} />{message}</div>}
            {page === 'register' ? (
              <form className="account-form" onSubmit={registerCustomer}>
                <label>Full name<input value={registerForm.name} onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })} placeholder="Your full name" autoComplete="name" required /></label>
                <label>Email address<input type="email" value={registerForm.email} onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })} placeholder="you@example.com" autoComplete="email" required /></label>
                <label>Phone number<input type="tel" value={registerForm.phone} onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })} placeholder="+91 98765 43210" autoComplete="tel" required /></label>
                <label>Password<input type="password" value={registerForm.password} onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })} placeholder="At least 8 characters" autoComplete="new-password" required /></label>
                <label>Confirm password<input type="password" value={registerForm.confirm} onChange={(e) => setRegisterForm({ ...registerForm, confirm: e.target.value })} placeholder="Enter it again" autoComplete="new-password" required /></label>
                <p className="account-security-note"><KeyRound size={14} /> The User Service stores a bcrypt password hash, never your original password.</p>
                <button className="account-submit" type="submit">Create account <ArrowRight size={16} /></button>
              </form>
            ) : (
              <form className="account-form" onSubmit={loginCustomer}>
                <label>Email address<input type="email" value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} placeholder="you@example.com" autoComplete="email" required /></label>
                <label>Password<input type="password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} placeholder="Your account password" autoComplete="current-password" required /></label>
                <p className="account-security-note"><KeyRound size={14} /> The User Service verifies your password and restores your server-side login session.</p>
                <button className="account-submit" type="submit">Sign in <ArrowRight size={16} /></button>
              </form>
            )}
            <div className="account-auth-switch">
              {page === 'register' ? <>Already have a demo account? <button onClick={() => { setPage('login'); setMessage('') }}>Sign in</button></> : <>New to SameedOps? <button onClick={() => { setPage('register'); setMessage('') }}>Create an account</button></>}
            </div>
            <button className="account-admin-preview" onClick={() => { setPage('admin'); setAdminTab('overview'); setMessage('') }}><LayoutDashboard size={15} /> Preview admin dashboard <ArrowRight size={14} /></button>
          </div>
        </div>
      ) : page === 'admin' ? (
        <div className="admin-portal">
          <div className="admin-side">
            <span className="admin-side-label">ADMIN PREVIEW</span>
            {[
              { id: 'overview', label: 'Overview', icon: LayoutDashboard },
              { id: 'orders', label: 'Orders', icon: ClipboardList },
              { id: 'products', label: 'Products', icon: Package },
              { id: 'customers', label: 'Customers', icon: Users },
            ].map(({ id, label, icon: Icon }) => (
              <button key={id} className={adminTab === id ? 'selected' : ''} onClick={() => setAdminTab(id as typeof adminTab)}><Icon size={17} />{label}</button>
            ))}
            <div className="admin-side-bottom"><p>Preview data is stored locally in this browser.</p><button onClick={() => { setPage(user ? 'dashboard' : 'login'); setMessage('') }}><ArrowLeft size={15} /> Exit admin preview</button></div>
          </div>
          <div className="admin-content">
            <div className="account-page-heading">
              <div><span className="section-kicker">SAMEEDOPS CONTROL CENTRE</span><h1>{adminTab === 'overview' ? 'Dashboard overview' : adminTab === 'orders' ? 'Order management' : adminTab === 'products' ? 'Product catalogue' : 'Customer overview'}</h1><p>Local demonstration dashboard — not connected to a live store.</p></div>
              <span className="admin-preview-chip"><ShieldCheck size={14} /> Admin preview only</span>
            </div>
            {adminTab === 'overview' && (
              <>
                <div className="admin-stat-grid">
                  <div><span><Wallet /></span><small>Recorded demo order value</small><strong>{formatPrice(revenue)}</strong><em>From this browser only</em></div>
                  <div><span><ClipboardList /></span><small>Demo orders</small><strong>{orders.length}</strong><em>Locally saved orders</em></div>
                  <div><span><Users /></span><small>Registered demo profiles</small><strong>{users.length}</strong><em>This browser only</em></div>
                  <div><span><Package /></span><small>Catalogue products</small><strong>12</strong><em>Sample product data</em></div>
                </div>
                <div className="admin-panel">
                  <div className="admin-panel-heading"><h2>Recent orders</h2><button onClick={() => setAdminTab('orders')}>View all <ArrowRight size={14} /></button></div>
                  {orders.length ? orders.slice(0, 5).map((order) => <div className="admin-order-row" key={order.id}><span className="admin-order-icon"><ShoppingBag size={16} /></span><div><strong>{order.id}</strong><small>{order.address.fullName} · {formatDate(order.createdAt)}</small></div><span className="order-status">{order.status}</span><b>{formatPrice(order.total)}</b></div>) : <div className="admin-empty">No demo orders have been placed yet.</div>}
                </div>
              </>
            )}
            {adminTab === 'orders' && <div className="admin-panel"><div className="admin-panel-heading"><h2>All recorded orders</h2><span>{orders.length} orders</span></div>{orders.length ? orders.map((order) => <div className="admin-order-row" key={order.id}><span className="admin-order-icon"><ShoppingBag size={16} /></span><div><strong>{order.id}</strong><small>{order.address.fullName} · {order.paymentStatus}</small></div><span className="order-status">{order.status}</span><b>{formatPrice(order.total)}</b></div>) : <div className="admin-empty">Orders placed in this browser will appear here.</div>}</div>}
            {adminTab === 'products' && <div className="admin-panel"><div className="admin-panel-heading"><h2>Sample catalogue</h2><span>Read-only demo</span></div><div className="admin-product-list">{['Nova X15 Pro Smartphone','VertexBook Pro 16','Sonara ANC 700 Headphones','Pulse Watch 4','Lumen Studio Mirrorless Camera','Arcadia Wireless Controller'].map((name, index) => <div key={name}><span className="admin-product-number">0{index + 1}</span><strong>{name}</strong><span className="order-status">Demo listing</span></div>)}</div></div>}
            {adminTab === 'customers' && <div className="admin-panel"><div className="admin-panel-heading"><h2>Registered demo profiles</h2><span>{users.length} profiles</span></div>{users.length ? users.map((customer) => <div className="admin-order-row" key={customer.id}><span className="admin-order-icon"><User size={16} /></span><div><strong>{customer.name}</strong><small>{customer.email} · {customer.phone}</small></div><span className="order-status">Demo customer</span><b>{formatDate(customer.joinedAt)}</b></div>) : <div className="admin-empty">No demo customer profiles are registered in this browser.</div>}</div>}
            <p className="admin-security-warning"><ShieldCheck size={15} /> This is a UI and local-data preview. Do not use it for real customer, payment, inventory or business operations. Admin authorization will be enforced by the backend.</p>
          </div>
        </div>
      ) : (
        <div className="account-member-layout">
          <aside className="account-sidebar">
            <div className="account-sidebar-user"><span className="account-avatar">{user?.name.slice(0, 1).toUpperCase()}</span><div><strong>{user?.name}</strong><small>{user?.email}</small></div></div>
            <span className="account-sidebar-label">MY ACCOUNT</span>
            {menuItems.map(({ id, label, icon: Icon }) => <button key={id} className={page === id ? 'active' : ''} onClick={() => { setPage(id); setMessage('') }}><Icon size={17} />{label}</button>)}
            <div className="account-sidebar-divider" />
            <button onClick={continueToCheckout}><ShoppingBag size={17} />Checkout</button>
            <button onClick={() => { setPage('admin'); setAdminTab('overview') }}><LayoutDashboard size={17} />Admin preview</button>
            <button className="account-logout" onClick={logout}><LogOut size={17} />Sign out</button>
          </aside>

          <div className="account-member-content">
            {page === 'dashboard' && (
              <>
                <div className="account-page-heading"><div><span className="section-kicker">YOUR SAMEEDOPS SPACE</span><h1>Hello, {user?.name.split(' ')[0]}.</h1><p>Here's a quick look at your account activity on this device.</p></div><span className="account-member-chip"><BadgeCheck size={14} /> Signed-in customer</span></div>
                <div className="account-summary-grid">
                  <button onClick={() => setPage('orders')}><span><ClipboardList /></span><strong>{orders.length}</strong><small>My orders</small></button>
                  <button onClick={() => setPage('addresses')}><span><MapPin /></span><strong>{addresses.length}</strong><small>Saved addresses</small></button>
                  <div><span><CalendarDays /></span><strong>{formatDate(user?.joinedAt ?? new Date().toISOString())}</strong><small>Member since</small></div>
                </div>
                <div className="account-panel">
                  <div className="account-panel-heading"><div><h2>Recent orders</h2><p>Your latest demo orders</p></div><button onClick={() => setPage('orders')}>View all <ArrowRight size={14} /></button></div>
                  {orders.length ? orders.slice(0, 3).map((order) => <div className="account-order-row" key={order.id}><span className="account-order-icon"><PackageCheck /></span><div><strong>{order.id}</strong><small>{formatDate(order.createdAt)} · {order.lines.length} product line(s)</small></div><span className="order-status">{order.status}</span><b>{formatPrice(order.total)}</b></div>) : <div className="account-empty-inline"><Package size={22} /><span>You have no orders yet. Your demo order history will appear here.</span></div>}
                </div>
                <div className="account-panel account-shortcuts">
                  <div className="account-panel-heading"><div><h2>Quick actions</h2><p>Manage your shopping details</p></div></div>
                  <button onClick={() => setPage('profile')}><User /> Edit profile <ChevronRight /></button>
                  <button onClick={() => setPage('addresses')}><MapPin /> Manage addresses <ChevronRight /></button>
                  <button onClick={() => setPage('orders')}><ClipboardList /> Track an order <ChevronRight /></button>
                </div>
              </>
            )}

            {page === 'profile' && (
              <>
                <div className="account-page-heading"><div><span className="section-kicker">PERSONAL INFORMATION</span><h1>My profile</h1><p>Keep your contact details up to date.</p></div></div>
                <div className="account-panel account-form-panel">
                  <div className="account-panel-heading"><div><h2>Profile details</h2><p>Changes are saved to your customer account in PostgreSQL.</p></div></div>
                  {message && <div className="account-alert">{message}</div>}
                  <form className="account-form account-profile-form" onSubmit={saveProfile}>
                    <label>Full name<input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} required /></label>
                    <label>Email address<input value={user?.email ?? ''} disabled /></label>
                    <label>Phone number<input type="tel" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} /></label>
                    <label>Customer reference<input value={user?.id ?? ''} disabled /></label>
                    <button className="account-submit" type="submit">Save profile <Check size={16} /></button>
                  </form>
                </div>
              </>
            )}

            {page === 'orders' && (
              <>
                <div className="account-page-heading"><div><span className="section-kicker">YOUR PURCHASE HISTORY</span><h1>My orders</h1><p>View the demo orders placed from this browser.</p></div><span className="account-member-chip">{orders.length} order(s)</span></div>
                <div className="account-panel">
                  {orders.length ? orders.map((order) => <article className="order-card" key={order.id}>
                    <div className="order-card-top"><div><span className="section-kicker">ORDER REFERENCE</span><h2>{order.id}</h2><small>Placed {formatDate(order.createdAt)}</small></div><span className="order-status">{order.status}</span></div>
                    <div className="order-card-lines">{order.lines.map((line) => <div key={line.id}><img src={line.image} alt={line.name} /><span>{line.name}<small>Qty: {line.quantity}</small></span><strong>{formatPrice(line.price * line.quantity)}</strong></div>)}</div>
                    <div className="order-card-bottom"><span>Payment: {order.paymentStatus}</span><strong>{formatPrice(order.total)}</strong></div>
                    <div className="order-card-actions"><button onClick={() => { setConfirmedOrder(order); setPage('confirmation') }}><FileText size={14} /> View order summary</button></div>
                  </article>) : <div className="account-empty-block"><Package size={34} /><h2>No orders yet</h2><p>Once you place a demo order, its summary will appear here.</p></div>}
                </div>
              </>
            )}

            {page === 'addresses' && (
              <>
                <div className="account-page-heading"><div><span className="section-kicker">DELIVERY DETAILS</span><h1>Saved addresses</h1><p>Manage the addresses available to your demo checkout.</p></div><button className="account-primary-small" onClick={openNewAddress}><Plus size={15} /> Add address</button></div>
                {message && <div className="account-alert">{message}</div>}
                {addressEditorOpen && (
                  <div className="account-panel address-editor">
                    <div className="account-panel-heading"><div><h2>{editingAddressId ? 'Edit address' : 'Add a new address'}</h2><p>Address details are stored in your customer account.</p></div><button className="icon-button" onClick={() => setAddressEditorOpen(false)} aria-label="Close address form"><X /></button></div>
                    <form className="account-form address-form" onSubmit={saveAddress}>
                      <label>Address label<select value={addressForm.label} onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}><option>Home</option><option>Work</option><option>Other</option></select></label>
                      <label>Full name *<input value={addressForm.fullName} onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })} required /></label>
                      <label>Phone number *<input type="tel" value={addressForm.phone} onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })} required /></label>
                      <label className="address-wide">Address line 1 *<input value={addressForm.line1} onChange={(e) => setAddressForm({ ...addressForm, line1: e.target.value })} required /></label>
                      <label className="address-wide">Address line 2<input value={addressForm.line2} onChange={(e) => setAddressForm({ ...addressForm, line2: e.target.value })} /></label>
                      <label>City *<input value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} required /></label>
                      <label>State *<input value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })} required /></label>
                      <label>Country<input value={addressForm.country} onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })} required /></label>
                      <label>PIN code *<input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={addressForm.postalCode} onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value.replace(/\D/g, '').slice(0, 6) })} required /></label>
                      <label className="address-default"><input type="checkbox" checked={addressForm.isDefault} onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })} /> Set as default address</label>
                      <div className="address-form-actions"><button className="account-submit" type="submit">Save address <Check size={15} /></button><button type="button" className="account-cancel" onClick={() => setAddressEditorOpen(false)}>Cancel</button></div>
                    </form>
                  </div>
                )}
                <div className="account-address-grid">
                  {addresses.map((address) => <article className="saved-address-card" key={address.id}>
                    <div className="saved-address-head"><span><Home size={16} /> {address.label}</span>{address.isDefault && <small>DEFAULT</small>}</div>
                    <strong>{address.fullName}</strong><p>{address.line1}{address.line2 ? ', ' + address.line2 : ''}<br />{address.city}, {address.state} {address.postalCode}</p><small className="saved-address-phone">{address.phone}</small>
                    <div className="saved-address-actions"><button onClick={() => editAddress(address)}><Pencil size={13} /> Edit</button>{!address.isDefault && <button onClick={() => makeDefaultAddress(address.id)}>Set default</button>}<button className="address-delete" onClick={() => removeAddress(address.id)}><Trash2 size={13} /> Remove</button></div>
                  </article>)}
                </div>
                {!addresses.length && !addressEditorOpen && <div className="account-empty-block"><MapPin size={34} /><h2>No saved addresses</h2><p>Add an address to make demo checkout available.</p><button className="account-primary-small" onClick={openNewAddress}><Plus size={15} /> Add address</button></div>}
              </>
            )}

            {page === 'checkout' && (
              <>
                <div className="account-page-heading"><div><span className="section-kicker">FINAL STEP</span><h1>Checkout</h1><p>Review delivery and demo payment preferences.</p></div><span className="account-member-chip"><ShieldCheck size={14} /> Demo checkout</span></div>
                {message && <div className="account-alert">{message}</div>}
                {cartItems.length === 0 ? <div className="account-empty-block"><ShoppingBag size={34} /><h2>Your cart is empty</h2><p>Add a product before starting checkout.</p><button className="account-primary-small" onClick={onContinueShopping}>Explore products</button></div> : (
                  <form className="checkout-layout" onSubmit={placeDemoOrder}>
                    <div className="checkout-main">
                      <section className="account-panel checkout-section"><div className="checkout-step-heading"><span>1</span><div><h2>Delivery address</h2><p>Choose where your order should be sent.</p></div><button type="button" onClick={() => setPage('addresses')}><Plus size={14} /> Manage</button></div>
                        {addresses.length ? <div className="checkout-address-options">{addresses.map((address) => <label key={address.id} className={activeAddress?.id === address.id ? 'selected' : ''}><input type="radio" name="address" checked={activeAddress?.id === address.id} onChange={() => setSelectedAddressId(address.id)} /><span><strong>{address.fullName} · {address.label}</strong><small>{address.line1}, {address.city}, {address.state} {address.postalCode}</small><small>{address.phone}</small></span>{address.isDefault && <em>DEFAULT</em>}</label>)}</div> : <div className="checkout-no-address"><MapPin size={19} /><span>Add a saved address to continue.</span><button type="button" onClick={() => setPage('addresses')}>Add address</button></div>}
                      </section>
                      <section className="account-panel checkout-section"><div className="checkout-step-heading"><span>2</span><div><h2>Delivery method</h2><p>Choose a demonstration delivery option.</p></div></div>
                        <div className="checkout-choice-list">
                          <label className={deliveryMethod === 'standard' ? 'selected' : ''}><input type="radio" name="delivery" checked={deliveryMethod === 'standard'} onChange={() => setDeliveryMethod('standard')} /><span><strong>Standard delivery</strong><small>Estimated 4–6 business days</small></span><b>{cartSubtotal >= 4999 ? 'FREE' : formatPrice(199)}</b></label>
                          <label className={deliveryMethod === 'express' ? 'selected' : ''}><input type="radio" name="delivery" checked={deliveryMethod === 'express'} onChange={() => setDeliveryMethod('express')} /><span><strong>Express delivery</strong><small>Estimated 2–3 business days</small></span><b>{formatPrice(399)}</b></label>
                          <label className={deliveryMethod === 'next-day' ? 'selected' : ''}><input type="radio" name="delivery" checked={deliveryMethod === 'next-day'} onChange={() => setDeliveryMethod('next-day')} /><span><strong>Next-day delivery</strong><small>Subject to service availability</small></span><b>{formatPrice(799)}</b></label>
                        </div>
                      </section>
                      <section className="account-panel checkout-section"><div className="checkout-step-heading"><span>3</span><div><h2>Payment preference</h2><p>No online payment will be processed.</p></div></div>
                        <div className="checkout-choice-list">
                          <label className={paymentMethod === 'Cash on Delivery' ? 'selected' : ''}><input type="radio" name="payment" checked={paymentMethod === 'Cash on Delivery'} onChange={() => setPaymentMethod('Cash on Delivery')} /><span><strong>Cash on Delivery</strong><small>Payment would be due at delivery in a live system.</small></span><Wallet size={18} /></label>
                          <label className={paymentMethod === 'Demo online payment' ? 'selected' : ''}><input type="radio" name="payment" checked={paymentMethod === 'Demo online payment'} onChange={() => setPaymentMethod('Demo online payment')} /><span><strong>Demo online payment</strong><small>Creates an order only; no payment details are requested.</small></span><CreditCard size={18} /></label>
                        </div>
                        <p className="checkout-demo-warning"><ShieldCheck size={15} /> This is a frontend demonstration. No card numbers, CVVs, banking passwords or real payment credentials are collected. Payment remains unverified.</p>
                      </section>
                    </div>
                    <aside className="checkout-summary account-panel"><span className="section-kicker">ORDER SUMMARY</span><h2>Your order</h2><div className="checkout-summary-items">{cartItems.map((item) => <div key={item.id}><img src={item.image} alt={item.name} /><span><strong>{item.name}</strong><small>Qty {item.quantity}</small></span><b>{formatPrice(item.price * item.quantity)}</b></div>)}</div><div className="checkout-total-line"><span>Subtotal</span><strong>{formatPrice(cartSubtotal)}</strong></div><div className="checkout-total-line"><span>Delivery</span><strong>{shipping === 0 ? 'FREE' : formatPrice(shipping)}</strong></div><div className="checkout-grand-total"><span>Estimated total</span><strong>{formatPrice(estimatedTotal)}</strong></div><button className="account-submit checkout-place-button" type="submit" disabled={!activeAddress}>Place demo order <ArrowRight size={16} /></button><p className="checkout-summary-note">By placing this demo order, a local order record is created in this browser only.</p></aside>
                  </form>
                )}
              </>
            )}

            {page === 'confirmation' && confirmedOrder && (
              <div className="order-confirmation">
                <span className="confirmation-icon"><Check size={32} /></span>
                <span className="section-kicker">ORDER REQUEST RECORDED</span>
                <h1>Thank you, {user?.name.split(' ')[0] ?? confirmedOrder.address.fullName.split(' ')[0]}.</h1>
                <p>Your demo order has been saved locally. This is not a live purchase and no payment has been processed.</p>
                <div className="confirmation-reference"><span>ORDER REFERENCE</span><strong>{confirmedOrder.id}</strong><small>Placed on {formatDate(confirmedOrder.createdAt)}</small></div>
                <div className="confirmation-detail-grid"><div><span>Order status</span><strong>{confirmedOrder.status}</strong></div><div><span>Payment status</span><strong>{confirmedOrder.paymentStatus}</strong></div><div><span>Delivery method</span><strong>{confirmedOrder.deliveryMethod}</strong></div><div><span>Order total</span><strong>{formatPrice(confirmedOrder.total)}</strong></div></div>
                <div className="confirmation-address"><MapPin size={17} /><div><strong>Delivery address</strong><p>{confirmedOrder.address.fullName}<br />{confirmedOrder.address.line1}, {confirmedOrder.address.city}, {confirmedOrder.address.state} {confirmedOrder.address.postalCode}<br />{confirmedOrder.address.phone}</p></div></div>
                <div className="confirmation-actions"><button className="account-submit" onClick={() => setPage('orders')}>View my orders <ArrowRight size={16} /></button><button className="account-secondary-button" onClick={onContinueShopping}>Continue shopping</button></div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="account-portal-disclaimer"><ShieldCheck size={14} /> Customer accounts, login sessions, profiles and saved addresses use the backend and PostgreSQL. Orders, checkout and the admin preview are still local demonstrations until their microservices are connected.</div>
    </section>
  )
}
