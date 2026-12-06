'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import CatalogHeader from '@/components/catalog/CatalogHeader'
import CatalogProductCard from '@/components/catalog/CatalogProductCard'
import Link from 'next/link'

const SIZE_CONFIG = {
  '12gr':   { label: 'Drip 12g',          kg: 0.012 },
  '250gr':  { label: '250g',              kg: 0.25  },
  '340gr':  { label: '340gr',             kg: 0.34  },
  '500gr':  { label: '500g',              kg: 0.5   },
  '2500gr': { label: '2.5kg',             kg: 2.5   },
  'KILO':   { label: 'Kilo(s)',           kg: 1     },
}

const formatRoastDate = (dateStr) => {
  if (!dateStr) return ''
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return dateStr
  const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
  return `${match[3]} ${monthNames[parseInt(match[2], 10) - 1]} ${match[1]}`
}

function mapRow(row) {
  return {
    id:            row.id,
    name:          row.name,
    lot:           row.lot,
    roastDate:     row.roast_date,
    variety:       row.variety,
    process:       row.process,
    region:        row.region,
    altitude:      row.altitude,
    notes:         row.notes,
    prices: { '12gr': row.price_12, '250gr': row.price_250, '340gr': row.price_340, '500gr': row.price_500, '2500gr': row.price_2500, 'KILO': parseFloat(row.price_per_kg || 0) },
    inventoryKg:   parseFloat(row.inventory_kg),
    isOffer:       row.is_offer,
    offerDiscount: parseFloat(row.offer_discount),
    imageUrl:      row.image_url,
    isHidden:      !!row.is_hidden,
    productType:   row.product_type || 'RETAIL',
    minWeightKg:   parseInt(row.min_weight_kg || 1)
  }
}

export default function CatalogPage({ roaster, settings }) {
  const supabase = createClient()

  const [products, setProducts]         = useState([])
  const [loading, setLoading]           = useState(true)
  const [cart, setCart]                 = useState([])
  const [activeId, setActiveId]         = useState(null)
  const [panelOpen, setPanelOpen]       = useState(false)
  const [selectedWeight, setSelectedWeight] = useState(null)
  const [isDark, setIsDark]             = useState(false)
  const [user, setUser]                 = useState(null)

  const bulkEnabled = settings?.bulk_enabled || false
  const whitelabelEnabled = settings?.whitelabel_enabled || false
  const [activeTab, setActiveTab] = useState('RETAIL')

  // Check user authentication
  useEffect(() => {
    async function checkUser() {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      setUser(authUser)
    }
    checkUser()
  }, [supabase])

  // Theme Sync
  useEffect(() => {
    const saved = localStorage.getItem('veta_theme') || 'light'
    if (saved === 'dark') {
      document.body.classList.add('dark-theme')
      setIsDark(true)
    } else {
      document.body.classList.remove('dark-theme')
      setIsDark(false)
    }
  }, [])

  const toggleTheme = () => {
    const nextDark = !isDark
    setIsDark(nextDark)
    if (nextDark) {
      document.body.classList.add('dark-theme')
      localStorage.setItem('veta_theme', 'dark')
    } else {
      document.body.classList.remove('dark-theme')
      localStorage.setItem('veta_theme', 'light')
    }
  }

  // Close panel on Escape keypress
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setPanelOpen(false)
        if (cart.length === 0) setActiveId(null)
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [cart.length])


  // Load products
  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('products')
        .select('*')
        .eq('roaster_id', roaster.id)
        .order('created_at', { ascending: true })
      setProducts((data || []).map(mapRow))
      setLoading(false)
    }
    load()
  }, [roaster.id])

  const handleCardClick = useCallback((productId) => {
    setActiveId(productId)
    const p = products.find(x => x.id === productId)
    if (p && p.prices) {
      const firstAvailableWeight = Object.keys(SIZE_CONFIG).find(w => p.prices[w] > 0) || '250gr'
      setSelectedWeight(firstAvailableWeight)
    }
    setPanelOpen(true)
  }, [products])

  const filteredProducts = products.filter(p => {
    if (p.isHidden || p.inventoryKg <= 0) return false
    return (bulkEnabled || whitelabelEnabled) ? p.productType === activeTab : p.productType === 'RETAIL'
  })

  const handleQuantityChangeForWeightAndGrind = (wKey, grindOption, dir) => {
    const p = products.find(x => x.id === activeId)
    if (!p) return

    setCart(prev => {
      const cartItemsForProduct = prev.filter(item => item.productId === activeId)
      const currentCartWeight = cartItemsForProduct.reduce((sum, item) => sum + (SIZE_CONFIG[item.weight].kg * item.quantity), 0)
      const currentRemaining = Math.max(0, p.inventoryKg - currentCartWeight)

      const stepQty = (dir > 0 && !prev.find(i => i.productId === activeId && i.weight === wKey && i.grind === grindOption) && p.productType !== 'RETAIL') ? p.minWeightKg : 1

      if (dir > 0) {
        const itemWeight = SIZE_CONFIG[wKey].kg * stepQty
        if (currentRemaining < itemWeight) {
          alert(`No hay suficiente stock disponible. Restante: ${currentRemaining.toFixed(2).replace(/\.00$/, '')} kg`)
          return prev
        }
      }

      const existing = prev.find(i => i.productId === activeId && i.weight === wKey && i.grind === grindOption)
      if (existing) {
        let nextQty = existing.quantity + dir
        if (dir < 0 && nextQty > 0 && nextQty < (p.productType !== 'RETAIL' ? p.minWeightKg : 1)) {
          nextQty = 0 // Si bajamos del minimo, remover del carrito
        }

        if (nextQty <= 0) {
          const next = prev.filter(i => !(i.productId === activeId && i.weight === wKey && i.grind === grindOption))
          if (next.length === 0) {
            setPanelOpen(false)
            setActiveId(null)
          }
          return next
        }
        return prev.map(i => (i.productId === activeId && i.weight === wKey && i.grind === grindOption) ? { ...i, quantity: nextQty } : i)
      } else if (dir > 0) {
        return [...prev, { productId: activeId, weight: wKey, grind: grindOption, quantity: stepQty }]
      }
      return prev
    })
  }

  const handleExactQuantitySet = (wKey, grindOption, newQty) => {
    const p = products.find(x => x.id === activeId)
    if (!p) return

    setCart(prev => {
      if (newQty <= 0) {
        const next = prev.filter(i => !(i.productId === activeId && i.weight === wKey && i.grind === grindOption))
        if (next.length === 0 && prev.length === 1 && prev[0].productId === activeId) {
          setPanelOpen(false)
          setActiveId(null)
        }
        return next
      }

      const cartItemsForProduct = prev.filter(item => item.productId === activeId)
      const otherCartWeight = cartItemsForProduct
        .filter(i => !(i.weight === wKey && i.grind === grindOption))
        .reduce((sum, item) => sum + (SIZE_CONFIG[item.weight].kg * item.quantity), 0)

      const itemWeight = SIZE_CONFIG[wKey].kg * newQty
      if (p.inventoryKg < otherCartWeight + itemWeight) {
        alert(`No hay suficiente stock. Disponible: ${(p.inventoryKg - otherCartWeight).toFixed(2).replace(/\.00$/, '')} kg para esta opción.`)
        return prev
      }

      const existing = prev.find(i => i.productId === activeId && i.weight === wKey && i.grind === grindOption)
      if (existing) {
        return prev.map(i => (i.productId === activeId && i.weight === wKey && i.grind === grindOption) ? { ...i, quantity: newQty } : i)
      } else {
        return [...prev, { productId: activeId, weight: wKey, grind: grindOption, quantity: newQty }]
      }
    })
  }

  const removeFromCart = (productId, wKey, grindOption) => {
    setCart(prev => {
      const next = prev.filter(i => !(i.productId === productId && i.weight === wKey && i.grind === grindOption))
      if (next.length === 0) {
        setPanelOpen(false)
        setActiveId(null)
      }
      return next
    })
  }

  const total = cart.reduce((sum, item) => {
    const p = products.find(x => x.id === item.productId)
    if (!p || !item.weight) return sum
    let price = p.prices[item.weight]
    if (p.isOffer) price = Math.round(price * (1 - p.offerDiscount))
    return sum + (price * item.quantity)
  }, 0)

  const buildWhatsAppMsg = () => {
    let msg = `*☕ NUEVO PEDIDO — ${roaster.name.toUpperCase()}*%0A%0A`
    cart.forEach((item, idx) => {
      const p = products.find(x => x.id === item.productId)
      if (!p || !item.weight) return
      let price = p.prices[item.weight]
      if (p.isOffer) price = Math.round(price * (1 - p.offerDiscount))
      const sub = price * item.quantity
      msg += `*${idx + 1}. ${item.quantity}x ${p.variety}* (Caficultor: ${p.name})%0A`
      msg += `• ${SIZE_CONFIG[item.weight].label} · ${item.grind}%0A`
      msg += `• Valor unitario: $${price.toLocaleString()}%0A`
      msg += `• Subtotal: $${sub.toLocaleString()}%0A%0A`
    })
    msg += `*TOTAL: $${total.toLocaleString()}*%0A%0A_¡Hola! Quisiera hacer este pedido._`
    return `https://wa.me/${roaster.phone}?text=${msg}`
  }

  const handleOrderSubmit = async () => {
    const missingSize = cart.some(it => !it.weight)
    if (missingSize) {
      alert('Por favor selecciona el gramaje para cada café.')
      return
    }

    const insufficient = cart.some(it => {
      const p = products.find(x => x.id === it.productId)
      return p && it.weight && p.inventoryKg < (SIZE_CONFIG[it.weight].kg * it.quantity)
    })

    if (insufficient) {
      alert('Stock insuficiente para concretar el pedido de alguna de las variedades seleccionadas.')
      return
    }

    // Redirigir a WhatsApp
    const waUrl = buildWhatsAppMsg()
    window.open(waUrl, '_blank')

    // Descontar inventario en Supabase
    for (const item of cart) {
      const p = products.find(x => x.id === item.productId)
      if (!p || !item.weight) continue
      const kgToDeduct = SIZE_CONFIG[item.weight].kg * item.quantity
      const newKg = Math.max(0, p.inventoryKg - kgToDeduct)

      await supabase
        .from('products')
        .update({ inventory_kg: newKg })
        .eq('id', item.productId)
    }

    // Actualizar estado local del inventario
    setProducts(prev => prev.map(p => {
      const itemsForProduct = cart.filter(i => i.productId === p.id)
      if (itemsForProduct.length === 0) return p
      const totalDeduct = itemsForProduct.reduce((sum, item) => sum + (SIZE_CONFIG[item.weight].kg * item.quantity), 0)
      return {
        ...p,
        inventoryKg: Math.max(0, p.inventoryKg - totalDeduct)
      }
    }))

    // Resetear carrito localmente
    setCart([])
    setPanelOpen(false)
    setActiveId(null)
  }


  const panelVisible = cart.length > 0 || panelOpen
  const panelTranslate = !panelVisible ? '100%' : panelOpen ? '0%' : 'calc(100% - 68px)'

  return (
    <div className="app-shell" data-palette={roaster.theme_palette || 'default'}>

      {/* Header */}
      <CatalogHeader 
        roaster={roaster}
        user={user}
        isDark={isDark}
        toggleTheme={toggleTheme}
      />

      {/* Product list */}
      <main style={{
        flex: 1, overflowY: 'auto',
        paddingBottom: panelVisible ? '160px' : '1rem',
        transition: 'padding-bottom 0.3s',
      }}>
        {(bulkEnabled || whitelabelEnabled) && (
          <div style={{ display: 'flex', width: '100%', background: 'var(--bg)', borderBottom: '1px solid var(--glass-border)' }}>
            <button 
              onClick={() => setActiveTab('RETAIL')}
              style={{
                flex: 1,
                background: activeTab === 'RETAIL' ? 'var(--text-primary)' : 'transparent',
                border: 'none',
                color: activeTab === 'RETAIL' ? 'var(--bg)' : 'var(--text-primary)',
                borderRadius: '0 0 16px 16px',
                padding: '0.8rem 0.5rem', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.75rem', fontWeight: 600,
                transition: 'all 0.2s', whiteSpace: 'nowrap'
              }}
            >
              Café Tostado
            </button>

            {bulkEnabled && (
              <button 
                onClick={() => setActiveTab('BULK')}
                style={{
                  flex: 1,
                  background: activeTab === 'BULK' ? 'var(--text-primary)' : 'transparent',
                  border: 'none',
                  color: activeTab === 'BULK' ? 'var(--bg)' : 'var(--text-primary)',
                  borderRadius: '0 0 16px 16px',
                  padding: '0.8rem 0.5rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.75rem', fontWeight: 600,
                  transition: 'all 0.2s', whiteSpace: 'nowrap'
                }}
              >
                A Granel
              </button>
            )}

            {whitelabelEnabled && (
              <button 
                onClick={() => setActiveTab('WHITELABEL')}
                style={{
                  flex: 1,
                  background: activeTab === 'WHITELABEL' ? 'var(--text-primary)' : 'transparent',
                  border: 'none',
                  color: activeTab === 'WHITELABEL' ? 'var(--bg)' : 'var(--text-primary)',
                  borderRadius: '0 0 16px 16px',
                  padding: '0.8rem 0.5rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.75rem', fontWeight: 600,
                  transition: 'all 0.2s', whiteSpace: 'nowrap'
                }}
              >
                Marca Blanca
              </button>
            )}
          </div>
        )}
        
        {/* Contenedor interno para los productos para compensar el padding removido del main */}
        <div style={{ padding: '1rem 0.9rem' }}>
          {loading ? (
          <SkeletonCards />
        ) : filteredProducts.length === 0 ? (
          <EmptyState />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.8rem' }}>
            {filteredProducts.map((p, i) => {
            const cartItemsForProduct = cart.filter(c => c.productId === p.id)
            const cartWeight = cartItemsForProduct.reduce((sum, item) => sum + (SIZE_CONFIG[item.weight].kg * item.quantity), 0)
            const remainingStock = Math.max(0, p.inventoryKg - cartWeight)

            return (
              <CatalogProductCard
                key={p.id}
                product={p}
                remainingStock={remainingStock}
                isInCart={cart.some(c => c.productId === p.id)}
                isDark={isDark}
                animDelay={i * 0.06 + 0.04}
                onClick={() => handleCardClick(p.id)}
              />
            )
          })}
          </div>
        )}
        </div>

        {!loading && filteredProducts.length > 0 && (
          <footer style={{
            marginTop: '3rem',
            borderTop: '1px solid var(--glass-border)',
            paddingTop: '2rem',
            paddingBottom: '1rem',
            color: 'var(--text-muted)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
            alignItems: 'center',
            textAlign: 'center'
          }}>

            {/* Legal Notice */}
            <div style={{
              fontSize: '0.52rem',
              lineHeight: 1.5,
              maxWidth: 400,
              padding: '0 0.5rem',
              color: 'var(--text-muted)'
            }}>
              <p style={{ fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 0.3rem 0' }}>
                Aviso de Propiedad Intelectual © 2026 Mouselab. Todos los derechos reservados.
              </p>
            </div>

            {/* Powered by AxisONE Coffee */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.35rem',
              fontSize: '0.56rem',
              fontWeight: 700,
              color: 'var(--text-muted)',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              marginTop: '0.8rem',
              opacity: 0.8
            }}>
              <span>Powered by AxisONE Coffee</span>
              <img 
                src="/logo-axisone.png" 
                alt="AxisONE Coffee" 
                style={{ 
                  height: '14px', 
                  width: 'auto', 
                  objectFit: 'contain',
                  filter: isDark ? 'brightness(0) invert(1)' : 'brightness(0) opacity(0.5)'
                }} 
              />
            </div>
          </footer>
        )}
      </main>

      {/* Backdrop Overlay */}
      <div 
        onClick={() => {
          setPanelOpen(false)
          setActiveId(null)
        }}
        className={`panel-backdrop ${panelOpen ? 'active' : ''}`}
      />

      {/* Bottom sheet */}
      <section 
        className="drawer-bottom-sheet"
        style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          background: activeId ? 'var(--bg-card)' : 'var(--panel-bg)',
          backdropFilter: activeId ? 'none' : 'blur(30px)',
          borderTop: activeId ? 'none' : '1px solid var(--glass-border)',
          borderTopLeftRadius: activeId ? 0 : 'var(--r-xl)',
          borderTopRightRadius: activeId ? 0 : 'var(--r-xl)',
          transform: `translateY(${panelTranslate})`,
          transition: 'transform 0.45s var(--smooth)',
          zIndex: 100,
          boxShadow: activeId ? 'none' : '0 -4px 40px var(--shadow-color)',
          height: activeId ? '100dvh' : 'auto',
          maxHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
        }}
      >
        {activeId ? (() => {
          const activeProduct = products.find(p => p.id === activeId)
          if (!activeProduct) return null

          const cartItemsForProduct = cart.filter(c => c.productId === activeProduct.id)
          const cartWeight = cartItemsForProduct.reduce((sum, item) => sum + (SIZE_CONFIG[item.weight].kg * item.quantity), 0)
          const remainingStock = Math.max(0, activeProduct.inventoryKg - cartWeight)

          let isCustomImg = !!activeProduct.imageUrl
          let bagImg = activeProduct.imageUrl
          if (!bagImg) {
            bagImg = '/bag-lavado.png'
            const proc = (activeProduct.process || '').toLowerCase()
            if (proc.includes('honey')) bagImg = '/bag-honey.png'
            else if (proc.includes('natural')) bagImg = '/bag-natural.png'
          }

          return (
            <div style={{ display: 'flex', flexDirection: 'column', background: 'var(--bg)', minHeight: '100%', position: 'relative' }}>
              
              {/* Botón flotante para cerrar (Sticky) */}
              <div style={{ position: 'sticky', top: '1rem', zIndex: 100, width: '100%', height: 0, display: 'flex', justifyContent: 'flex-end', paddingRight: '1rem' }}>
                <button 
                  onClick={() => {
                    setPanelOpen(false)
                    setActiveId(null)
                  }}
                  style={{
                    background: 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(0,0,0,0.05)',
                    borderRadius: '50%',
                    width: '38px',
                    height: '38px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: '#1A1A1A',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    transition: 'var(--t)'
                  }}
                  title="Volver al catálogo"
                >
                  <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>

              {/* Image Area - Flat cream background */}
              <div style={{ height: '40vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-card)', position: 'relative', overflow: 'hidden' }}>
                <img src={bagImg} alt="Coffee package" style={{ height: '90%', width: 'auto', objectFit: 'contain', zIndex: 1 }} />
              </div>

              {/* Product Details Area */}
              <div style={{ flex: 1, background: 'var(--bg)', padding: '1.5rem 1.4rem', borderTopLeftRadius: 'var(--r-xl)', borderTopRightRadius: 'var(--r-xl)', marginTop: '-1rem', zIndex: 2, position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div>
                    <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 0.2rem 0', letterSpacing: '-0.02em' }}>{activeProduct.variety}</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0 0 1rem 0', fontWeight: 500 }}>{activeProduct.name}</p>
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <span className="tag" style={{ background: 'var(--bg-card-2)', color: 'var(--text-primary)' }}>{activeProduct.region}</span>
                      <span className="tag" style={{ background: 'var(--bg-card-2)', color: 'var(--text-primary)' }}>{activeProduct.process}</span>
                      <span className="tag" style={{ background: 'var(--bg-card-2)', color: 'var(--text-primary)' }}>{activeProduct.altitude}</span>
                      <span className="tag" style={{
                        background: remainingStock <= 2 ? 'rgba(219, 68, 85, 0.1)' : 'var(--bg-card-2)',
                        color: remainingStock <= 2 ? '#db4455' : 'var(--text-primary)'
                      }}>
                        {remainingStock <= 2 ? 'Agotado' : `${remainingStock.toFixed(2).replace(/\.00$/, '')} kg`}
                      </span>
                      {activeProduct.roastDate && (
                        <span className="tag" style={{
                          background: 'rgba(158, 118, 63, 0.08)',
                          color: 'var(--gold)',
                          borderColor: 'rgba(158, 118, 63, 0.2)',
                        }}>
                          Tostado: {formatRoastDate(activeProduct.roastDate)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {activeProduct.notes && (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5, marginTop: '1rem', fontStyle: 'italic' }}>
                    "{activeProduct.notes}"
                  </p>
                )}

                <hr className="drawer-divider" />

                {/* Opciones de compra */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginBottom: '0.85rem' }}>
                  <span style={{ display: 'block', fontSize: '0.55rem', fontWeight: 600,
                    letterSpacing: '0.14em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Configura tu pedido
                  </span>
                  
                  {/* Selector de Pesos (Tabs) */}
                  <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '1rem', overflowX: 'auto', paddingBottom: '0.4rem', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    {Object.entries(SIZE_CONFIG).map(([wKey, cfg]) => {
                      if (!activeProduct.prices[wKey] || activeProduct.prices[wKey] <= 0) return null
                      const isSelected = selectedWeight === wKey
                      return (
                        <button
                          key={wKey}
                          onClick={() => setSelectedWeight(wKey)}
                          style={{
                            background: isSelected ? 'var(--text-primary)' : 'transparent',
                            color: isSelected ? 'var(--bg)' : 'var(--text-primary)',
                            border: `1px solid ${isSelected ? 'var(--text-primary)' : 'var(--glass-border)'}`,
                            padding: '0.3rem 0.8rem', borderRadius: '16px', fontSize: '0.75rem', fontWeight: 600,
                            cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.2s'
                          }}
                        >
                          {cfg.label}
                        </button>
                      )
                    })}
                  </div>

                  {/* Configuración del Peso Seleccionado */}
                  {selectedWeight && activeProduct.prices[selectedWeight] > 0 && (() => {
                    const wKey = selectedWeight
                    let unitPrice = activeProduct.prices[wKey] || 0
                    if (activeProduct.isOffer) unitPrice = Math.round(unitPrice * (1 - activeProduct.offerDiscount))

                    return (
                      <div style={{ marginBottom: '1.2rem', padding: '1rem', background: 'var(--bg-card-2)', borderRadius: 'var(--r-md)', border: '1px solid var(--glass-border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>Precio unidad</span>
                          <span style={{ fontSize: '1.4rem', color: 'var(--text-primary)', fontWeight: 700 }}>${unitPrice.toLocaleString()}</span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: wKey === '12gr' ? '1fr' : '1fr 1fr', gap: '1rem' }}>
                          {(wKey === '12gr' ? ['Drip'] : ['Grano', 'Molido']).map(g => {
                            const cartItem = cart.find(i => i.productId === activeId && i.weight === wKey && i.grind === g)
                            const qty = cartItem ? cartItem.quantity : 0

                            return (
                              <div key={g} style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                background: 'transparent',
                                border: 'none',
                                padding: '0'
                              }}>
                                <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                                  {g === 'Drip' ? 'Cantidad' : g}
                                </span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                  <button
                                    type="button"
                                    onClick={() => handleQuantityChangeForWeightAndGrind(wKey, g, -1)}
                                    style={{ 
                                      background: 'none', border: '1px solid var(--text-muted)', color: 'var(--text-primary)', 
                                      width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', 
                                      fontSize: '0.9rem', cursor: 'pointer', opacity: qty > 0 ? 1 : 0.3
                                    }}
                                  >
                                    -
                                  </button>
                                  <input
                                    type="number"
                                    min="0"
                                    value={qty === 0 ? '' : qty}
                                    placeholder="0"
                                    onChange={(e) => {
                                      let val = parseInt(e.target.value, 10)
                                      if (isNaN(val) || val < 0) val = 0
                                      handleExactQuantitySet(wKey, g, val)
                                    }}
                                    style={{
                                      width: '44px', textAlign: 'center', background: 'transparent',
                                      border: 'none', color: 'var(--text-primary)',
                                      fontSize: '1rem', fontWeight: 700, outline: 'none',
                                      WebkitAppearance: 'none', margin: 0, padding: 0
                                    }}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleQuantityChangeForWeightAndGrind(wKey, g, 1)}
                                    style={{ 
                                      background: 'none', border: '1px solid var(--text-primary)', color: 'var(--text-primary)', 
                                      width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', 
                                      fontSize: '1rem', cursor: 'pointer'
                                    }}
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })()}
                </div>

                {/* Resumen del pedido si hay otros ítems */}
                {cart.length > 0 && (
                  <>
                    <hr className="drawer-divider" />
                    <span style={{ display: 'block', fontSize: '0.55rem', fontWeight: 600,
                      letterSpacing: '0.14em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.6rem' }}>
                      Resumen de tu pedido
                    </span>
                    <div style={{ marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {cart.map(item => {
                        const cp = products.find(x => x.id === item.productId)
                        if (!cp) return null
                        let price = item.weight ? cp.prices[item.weight] : 0
                        if (item.weight && cp.isOffer) price = Math.round(price * (1 - cp.offerDiscount))
                        const subtotal = price * item.quantity
                        return (
                          <div 
                            key={item.productId + '-' + item.weight + '-' + item.grind}
                            style={{
                              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                              background: 'var(--glass)',
                              border: '1px solid var(--glass-border)',
                              borderRadius: 'var(--r-sm)', padding: '0.55rem 0.8rem',
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                {cp.variety} <span style={{ fontSize: '0.68rem', color: 'var(--gold)', fontWeight: 600 }}>(x{item.quantity})</span>
                              </div>
                              <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>
                                {item.weight ? SIZE_CONFIG[item.weight].label : '⚠'} · {item.grind}
                              </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--gold)' }}>
                                ${subtotal.toLocaleString()}
                              </span>
                              <button onClick={() => removeFromCart(item.productId, item.weight, item.grind)} style={{
                                background: 'none', border: 'none', color: 'var(--text-muted)',
                                cursor: 'pointer', fontSize: '1.1rem', lineHeight: 1,
                              }}>×</button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}

                <hr className="drawer-divider" />

                {/* Fila de acción final */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '1rem' }}>
                  <div>
                    <div style={{ fontSize: '0.52rem', fontWeight: 600, letterSpacing: '0.1em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total pedido</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                      ${total.toLocaleString()}
                    </div>
                  </div>
                  <button onClick={handleOrderSubmit} style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    background: 'linear-gradient(135deg, #25D366, #1EB858)',
                    color: '#fff', border: 'none', cursor: 'pointer',
                    padding: '0.85rem 1.4rem', borderRadius: 'var(--r-md)',
                    fontWeight: 700, fontSize: '0.76rem', letterSpacing: '0.04em',
                    textTransform: 'uppercase', boxShadow: '0 4px 16px rgba(37,211,102,0.25)',
                    transition: 'var(--t)',
                  }}>
                    <WhatsAppIcon />
                    Confirmar
                  </button>
                </div>
              </div>
            </div>
          )
        })() : (
          <>
            {/* Panel header / drag bar */}
            <div
              onClick={() => {
                if (cart.length > 0) {
                  setPanelOpen(o => !o)
                } else {
                  setPanelOpen(false)
                  setActiveId(null)
                }
              }}
              style={{
                height: 68, display: 'flex', alignItems: 'center',
                justifyContent: 'space-between', padding: '0 1.4rem',
                cursor: 'pointer', userSelect: 'none', position: 'relative',
              }}
            >
              <div style={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)',
                width: 36, height: 3, background: 'var(--glass-border)', borderRadius: 10 }} />
              <div>
                <div style={{ fontSize: '0.52rem', fontWeight: 700, letterSpacing: '0.14em',
                  color: 'var(--gold)', textTransform: 'uppercase' }}>Tu pedido</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  ${total.toLocaleString()}
                </div>
              </div>
              <span style={{ color: 'var(--text-muted)', transition: 'transform 0.3s',
                transform: panelOpen ? 'rotate(180deg)' : 'none' }}>▲</span>
            </div>

            {/* Panel body (default / cart summary view) */}
            <div style={{
              padding: '0 1.3rem 1.4rem',
              opacity: panelOpen ? 1 : 0,
              pointerEvents: panelOpen ? 'all' : 'none',
              transition: 'opacity 0.25s ease',
            }}>
              <div style={{ maxHeight: 220, overflowY: 'auto', marginBottom: '0.8rem',
                display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {cart.map(item => {
                  const p = products.find(x => x.id === item.productId)
                  if (!p) return null
                  let price = item.weight ? p.prices[item.weight] : 0
                  if (item.weight && p.isOffer) price = Math.round(price * (1 - p.offerDiscount))
                  const subtotal = price * item.quantity
                  const active = item.productId === activeId
                  return (
                    <div 
                      key={item.productId + '-' + item.weight + '-' + item.grind}
                      onClick={() => setActiveId(item.productId)}
                      style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        background: active ? 'var(--gold-dim)' : 'var(--glass)',
                        border: `1px solid ${active ? 'var(--gold)' : 'var(--glass-border)'}`,
                        borderRadius: 'var(--r-sm)', padding: '0.55rem 0.8rem',
                        cursor: 'pointer', transition: 'var(--t)',
                        boxShadow: active ? '0 2px 8px var(--gold-glow)' : 'none',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {p.variety} <span style={{ fontSize: '0.7rem', color: 'var(--gold)', fontWeight: 700 }}>(x{item.quantity})</span>
                        </div>
                        <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>
                          {item.weight ? SIZE_CONFIG[item.weight].label : '⚠ Selecciona gramaje'} · {item.grind} · {p.name}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }} onClick={(e) => e.stopPropagation()}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--gold)' }}>
                          ${subtotal.toLocaleString()}
                        </span>
                        <button onClick={() => removeFromCart(item.productId, item.weight, item.grind)} style={{
                          background: 'none', border: 'none', color: 'var(--text-muted)',
                          cursor: 'pointer', fontSize: '1rem', lineHeight: 1,
                        }}>×</button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Action row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                paddingTop: '0.9rem', borderTop: '1px solid var(--glass-border)' }}>
                <div>
                  <div style={{ fontSize: '0.52rem', fontWeight: 700, letterSpacing: '0.1em',
                    color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total final</div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--text-primary)',
                    letterSpacing: '-0.02em', lineHeight: 1.1 }}>${total.toLocaleString()}</div>
                </div>
                <button onClick={handleOrderSubmit} style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  background: 'linear-gradient(135deg, #25D366, #1EB858)',
                  color: '#fff', border: 'none', cursor: 'pointer',
                  padding: '0.85rem 1.2rem', borderRadius: 'var(--r-md)',
                  fontWeight: 700, fontSize: '0.74rem', letterSpacing: '0.04em',
                  textTransform: 'uppercase', boxShadow: '0 4px 16px rgba(37,211,102,0.25)',
                  transition: 'var(--t)',
                }}>
                  <WhatsAppIcon />
                  Pedir
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

// — Sub-components —


function SelectBtn({ active, onClick, children }) {
  return (
    <div 
      onClick={onClick} 
      className={`select-btn-item ${active ? 'active' : ''}`}
      style={{
        background: active ? 'var(--btn-select-active-bg)' : 'var(--btn-select-bg)',
        border: `1px solid ${active ? 'var(--btn-select-active-border)' : 'var(--btn-select-border)'}`,
        color: active ? 'var(--btn-select-active-text)' : 'var(--btn-select-text)',
        padding: '0.6rem 0.4rem',
        borderRadius: 'var(--r-sm)',
        fontSize: '0.74rem',
        fontWeight: active ? 700 : 500,
        fontFamily: 'Montserrat, sans-serif',
        textAlign: 'center',
        cursor: 'pointer',
        transition: 'var(--t)',
        transform: active ? 'translateY(-1px)' : 'none',
        boxShadow: active ? '0 4px 14px var(--gold-glow)' : 'none',
      }}
      onMouseEnter={(e) => {
        if (!active) {
          e.currentTarget.style.background = 'var(--btn-select-hover-bg)';
          e.currentTarget.style.color = 'var(--btn-select-hover-text)';
          e.currentTarget.style.borderColor = 'rgba(211,178,127,0.35)';
        }
      }}
      onMouseLeave={(e) => {
        if (!active) {
          e.currentTarget.style.background = 'var(--btn-select-bg)';
          e.currentTarget.style.color = 'var(--btn-select-text)';
          e.currentTarget.style.borderColor = 'var(--btn-select-border)';
        }
      }}
    >
      {children}
    </div>
  )
}

function SkeletonCards() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {[1,2,3].map(i => (
        <div key={i} style={{
          background: 'var(--bg-card)', border: '1px solid var(--glass-border)',
          borderRadius: 'var(--r-lg)', padding: '1.1rem',
          animation: 'pulseBadge 1.5s ease-in-out infinite',
        }}>
          <div style={{ height: '1rem', background: 'var(--glass)', borderRadius: 6, width: '60%', marginBottom: '0.7rem' }} />
          <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.6rem' }}>
            <div style={{ height: '0.8rem', background: 'var(--glass)', borderRadius: 4, width: 50 }} />
            <div style={{ height: '0.8rem', background: 'var(--glass)', borderRadius: 4, width: 40 }} />
          </div>
          <div style={{ height: '0.7rem', background: 'var(--glass)', borderRadius: 4, width: '80%' }} />
        </div>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
      <div style={{ fontSize: '2rem', marginBottom: '0.8rem' }}>☕</div>
      <p style={{ fontSize: '0.8rem', fontWeight: 600 }}>No hay variedades disponibles</p>
    </div>
  )
}

function WhatsAppIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  )
}
