'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function LoyaltySettingsModal({ isOpen, setIsOpen, roasterId, isDark, settings, setSettings }) {
  const [enabled, setEnabled] = useState(false)
  const [bulkEnabled, setBulkEnabled] = useState(false)
  const [whitelabelEnabled, setWhitelabelEnabled] = useState(false)
  const [ordersRequired, setOrdersRequired] = useState(10)
  const [rewardName, setRewardName] = useState('1 Bolsa de 250g Gratis')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const supabase = createClient()

  useEffect(() => {
    if (isOpen && roasterId) {
      loadSettings()
    }
  }, [isOpen, roasterId])

  const loadSettings = async () => {
    setLoading(true)
    setMessage('')
    const { data, error } = await supabase
      .from('roaster_settings')
      .select('*')
      .eq('roaster_id', roasterId)
      .single()

    if (data) {
      setEnabled(data.loyalty_program_enabled || false)
      setBulkEnabled(data.bulk_enabled || false)
      setWhitelabelEnabled(data.whitelabel_enabled || false)
      setOrdersRequired(data.loyalty_orders_required || 10)
      setRewardName(data.loyalty_reward_name || '1 Bolsa de 250g Gratis')
    }
    setLoading(false)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const { error } = await supabase
      .from('roaster_settings')
      .upsert({
        roaster_id: roasterId,
        loyalty_program_enabled: enabled,
        bulk_enabled: bulkEnabled,
        whitelabel_enabled: whitelabelEnabled,
        loyalty_orders_required: Number(ordersRequired),
        loyalty_reward_name: rewardName,
        updated_at: new Date().toISOString()
      }, { onConflict: 'roaster_id' })

    if (error) {
      setMessage(`❌ Error: ${error.message}`)
    } else {
      setMessage('✅ Configuración guardada con éxito.')
      if (setSettings) {
        setSettings(prev => ({
          ...prev,
          loyalty_program_enabled: enabled,
          bulk_enabled: bulkEnabled,
          whitelabel_enabled: whitelabelEnabled,
          loyalty_orders_required: Number(ordersRequired),
          loyalty_reward_name: rewardName
        }))
      }
      setTimeout(() => setIsOpen(false), 2000)
    }
    setLoading(false)
  }

  if (!isOpen) return null

  const Card = ({ title, icon, description, active, onClick, disabled }) => (
    <div 
      onClick={!disabled ? onClick : undefined}
      style={{
        background: active ? 'var(--green-dim)' : 'var(--glass)',
        border: active ? '2px solid var(--green)' : '1px solid var(--glass-border)',
        borderRadius: 'var(--r-md)',
        padding: '1rem',
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.7 : 1,
        transition: 'all 0.2s',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '0.4rem',
        position: 'relative'
      }}
    >
      {active && !disabled && (
        <div style={{ position: 'absolute', top: 10, right: 10, color: 'var(--green)' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
        </div>
      )}
      {disabled && (
        <div style={{ position: 'absolute', top: 10, right: 10, background: 'var(--green)', color: '#fff', fontSize: '0.6rem', padding: '0.2rem 0.5rem', borderRadius: '12px', fontWeight: 'bold' }}>
          ACTIVO
        </div>
      )}
      <span style={{ fontSize: '1.8rem' }}>{icon}</span>
      <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: active ? 'var(--green)' : 'var(--text-primary)', margin: 0 }}>{title}</h3>
      <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1.3, margin: 0 }}>{description}</p>
    </div>
  )

  return (
    <div 
      onClick={(e) => { if (e.target.id === 'loyalty-overlay') setIsOpen(false) }}
      id="loyalty-overlay"
      style={{
        position: 'absolute', inset: 0, zIndex: 200, 
        background: 'rgba(0,0,0,0.5)',
        backdropFilter: 'blur(8px)', padding: '0.6rem', 
        overflowY: 'auto', display: 'flex', alignItems: 'flex-end'
      }}
    >
      <div style={{
        background: 'linear-gradient(145deg, var(--bg-card), var(--bg-card-2))',
        border: '1px solid var(--glass-border)', borderRadius: 'var(--r-xl)',
        padding: '1.2rem', width: '100%', margin: 'auto', maxWidth: 480,
        color: 'var(--text-primary)',
        animation: 'slideUp 0.3s var(--spring)',
        position: 'relative'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <h2 style={{ fontFamily: 'var(--font-montserrat), sans-serif', fontSize: '1.2rem', color: 'var(--text-primary)', fontWeight: 800, letterSpacing: '0.04em' }}>
            Módulos de la Tienda
          </h2>
          <button type="button" onClick={() => setIsOpen(false)} style={{
            background: 'var(--glass)', border: '1px solid var(--glass-border)', color: 'var(--text-muted)',
            width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>×</button>
        </div>
        
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.5rem', lineHeight: 1.5 }}>
          Activa o desactiva las funciones que quieres ofrecer en tu Catálogo Público.
        </p>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', paddingBottom: '1rem' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
            <Card 
              icon={
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                  <path d="M3 6h18" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
              }
              title="Café Retail" 
              description="Venta de café tostado empacado (250g, 500g)." 
              active={true} 
              disabled={true} 
            />
            <Card 
              icon={
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="8" width="18" height="4" rx="1" />
                  <path d="M12 8v13" />
                  <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
                  <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
                </svg>
              }
              title="Fidelización" 
              description="Programa de puntos y recompensas." 
              active={enabled} 
              onClick={() => setEnabled(!enabled)} 
            />
            <Card 
              icon={
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <ellipse cx="12" cy="12" rx="7" ry="11" transform="rotate(30 12 12)" />
                  <path d="M9.5 7.5 C 13 10, 11 14, 14.5 16.5" />
                </svg>
              }
              title="A Granel" 
              description="Venta de café por Kilos (Tostado o Verde)." 
              active={bulkEnabled} 
              onClick={() => setBulkEnabled(!bulkEnabled)} 
            />
            <Card 
              icon={
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" />
                  <path d="M7 7h.01" />
                  <path d="M12 11.5a2 2 0 0 1 4 0c0 1.5-2 2-2 3" />
                  <path d="M14 17.5h.01" />
                </svg>
              }
              title="Marca Blanca" 
              description="Maquila o venta sin marca para empresas." 
              active={whitelabelEnabled} 
              onClick={() => setWhitelabelEnabled(!whitelabelEnabled)} 
            />
          </div>

          {enabled && (
            <div style={{ background: 'var(--glass)', padding: '1rem', borderRadius: 'var(--r-md)', marginTop: '0.5rem', border: '1px solid var(--green)' }}>
              <h4 style={{ margin: '0 0 1rem 0', color: 'var(--green)', fontSize: '0.9rem' }}>Configuración Fidelización</h4>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label>Compras requeridas para ganar</label>
                <input 
                  type="number" 
                  min="1" 
                  value={ordersRequired} 
                  onChange={(e) => setOrdersRequired(e.target.value)}
                  required={enabled}
                />
              </div>

              <div className="field">
                <label>Nombre de la Recompensa</label>
                <input 
                  type="text" 
                  value={rewardName} 
                  onChange={(e) => setRewardName(e.target.value)}
                  placeholder="Ej: 1 Bolsa de 250g Gratis"
                  required={enabled}
                />
              </div>
            </div>
          )}

          {message && (
            <p style={{ fontSize: '0.8rem', fontWeight: 600, color: message.startsWith('✅') ? 'var(--wa-green)' : 'var(--danger)', margin: '0.5rem 0' }}>
              {message}
            </p>
          )}

          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
            <button type="submit" className="btn-primary" disabled={loading} style={{ flex: 1, padding: '0.8rem' }}>
              {loading ? 'Guardando Cambios...' : 'Guardar Módulos'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
