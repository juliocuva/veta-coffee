'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function LoyaltyNotifications({ roasterId }) {
  const [notification, setNotification] = useState(null)
  const supabase = createClient()

  useEffect(() => {
    if (!roasterId) return

    const channel = supabase
      .channel('loyalty-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'loyalty_rewards',
          filter: `roaster_id=eq.${roasterId}`
        },
        (payload) => {
          const reward = payload.new
          setNotification({
            id: reward.id,
            phone: reward.customer_phone,
            rewardName: reward.reward_type
          })

          // Play a sound if available (optional)
          try {
            const audio = new Audio('/notification.mp3') // Si tienes un sonido
            audio.play().catch(() => {})
          } catch (e) {}

          // Auto-hide after 15 seconds
          setTimeout(() => {
            setNotification(null)
          }, 15000)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [roasterId, supabase])

  const markAsRedeemed = async () => {
    if (!notification) return

    await supabase
      .from('loyalty_rewards')
      .update({ is_redeemed: true })
      .eq('id', notification.id)

    setNotification(null)
  }

  if (!notification) return null

  return (
    <div style={{
      position: 'fixed',
      bottom: '2rem',
      right: '2rem',
      background: 'linear-gradient(135deg, #FFD134, #F2B900)',
      color: '#111',
      padding: '1.2rem',
      borderRadius: '12px',
      boxShadow: '0 12px 30px rgba(255, 209, 52, 0.4)',
      zIndex: 9999,
      maxWidth: '320px',
      animation: 'slideIn 0.3s ease-out forwards',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.8rem'
    }}>
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
      
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.8rem' }}>
        <div style={{ background: '#111', color: '#FFD134', borderRadius: '50%', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg viewBox="0 0 20 20" fill="currentColor" width="20" height="20">
            <path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1h4v1a2 2 0 11-4 0zM12 14c.015-.34.208-.646.477-.859a4 4 0 10-4.954 0c.27.213.462.519.476.859h4z" />
          </svg>
        </div>
        <div>
          <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            ¡Premio Alcanzado!
          </h4>
          <p style={{ margin: '0.3rem 0 0', fontSize: '0.8rem', lineHeight: 1.4, fontWeight: 500 }}>
            El cliente <strong>{notification.phone}</strong> acaba de completar las compras necesarias.
            <br />
            Premio: <strong>{notification.rewardName}</strong>
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button 
          onClick={markAsRedeemed}
          style={{
            flex: 1, background: '#111', color: '#FFF', border: 'none', padding: '0.6rem',
            borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer'
          }}
        >
          Entregado
        </button>
        <button 
          onClick={() => setNotification(null)}
          style={{
            flex: 1, background: 'rgba(0,0,0,0.1)', color: '#111', border: 'none', padding: '0.6rem',
            borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer'
          }}
        >
          Cerrar
        </button>
      </div>
    </div>
  )
}
