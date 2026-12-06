export default function CatalogProductCard({ product: p, remainingStock, isInCart, isDark, animDelay, onClick }) {
  const validPrices = Object.values(p.prices).filter(v => v > 0)
  const base = validPrices.length > 0 ? Math.min(...validPrices) : 0
  const displayPrice = p.isOffer ? Math.round(base * (1 - p.offerDiscount)) : base
  const formatPrice = (val) => '$' + val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")

  // Determine Image
  let isCustomImg = !!p.imageUrl
  let bagImg = p.imageUrl
  if (!bagImg) {
    bagImg = '/bag-lavado.png'
    const proc = (p.process || '').toLowerCase()
    if (proc.includes('honey')) bagImg = '/bag-honey.png'
    else if (proc.includes('natural')) bagImg = '/bag-natural.png'
  }

  // Styles based on light/dark mode for the minimal UI
  const cardBg = isDark ? 'var(--bg-card)' : '#FFFFFF'
  const imgBoxBg = isDark ? 'var(--bg-card-2)' : '#F9F6F0'
  const borderColor = isDark ? 'var(--glass-border)' : 'transparent'
  const textColor = isDark ? 'var(--text-primary)' : '#1A1A1A'
  const subtitleColor = isDark ? 'var(--text-muted)' : '#8A8A8A'

  return (
    <div
      onClick={onClick}
      style={{
        position: 'relative',
        background: cardBg,
        border: `1px solid ${borderColor}`,
        borderRadius: 'var(--r-xl)',
        padding: '0.6rem',
        marginBottom: '0.5rem',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.8rem',
        animation: `cardIn 0.4s var(--smooth) ${animDelay}s backwards`,
        boxShadow: isInCart ? '0 0 0 2px var(--text-primary)' : (isDark ? 'none' : '0 4px 16px rgba(0,0,0,0.04)'),
        transition: 'transform 0.2s, box-shadow 0.2s'
      }}
    >
      {/* Image Box */}
      <div style={{
        background: imgBoxBg,
        borderRadius: 'var(--r-lg)',
        width: '100%',
        paddingTop: '100%', // perfect square aspect ratio
        position: 'relative',
        overflow: 'hidden'
      }}>
        <img 
          src={bagImg} 
          alt={p.variety} 
          style={{
            position: 'absolute',
            top: '5%',
            left: '5%',
            width: '90%',
            height: '90%',
            objectFit: isCustomImg ? 'cover' : 'contain',
            borderRadius: isCustomImg ? 'var(--r-md)' : '0'
          }} 
        />
        {(p.isOffer || p.prices?.['12gr'] > 0) && (
          <div style={{
            position: 'absolute', top: 8, left: 8,
            display: 'flex', gap: '0.3rem', flexWrap: 'wrap'
          }}>
            {p.isOffer && (
              <div style={{
                background: textColor, color: isDark ? '#1A1A1A' : '#FFFFFF',
                fontSize: '0.65rem', fontWeight: 700, padding: '0.2rem 0.5rem', borderRadius: '10px'
              }}>
                -{Math.round(p.offerDiscount * 100)}%
              </div>
            )}
            {p.prices?.['12gr'] > 0 && (
              <div style={{
                background: textColor, color: isDark ? '#1A1A1A' : '#FFFFFF',
                fontSize: '0.65rem', fontWeight: 700, padding: '0.2rem 0.5rem', borderRadius: '10px'
              }}>
                Drips
              </div>
            )}
          </div>
        )}
      </div>

      {/* Info Box */}
      <div style={{ padding: '0 0.4rem 0.4rem 0.4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: textColor, margin: '0 0 0.2rem 0', letterSpacing: '-0.01em' }}>
            {p.variety}
          </h3>
          <p style={{ fontSize: '0.75rem', fontWeight: 500, color: subtitleColor, margin: '0 0 0.6rem 0' }}>
            {p.process} {p.region ? `· ${p.region}` : ''}
          </p>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: textColor, letterSpacing: '-0.02em' }}>
            {formatPrice(displayPrice)}
          </div>
        </div>

        {/* Add Button */}
        <div style={{
          width: 32, height: 32, borderRadius: '50%',
          background: textColor, color: isDark ? '#1A1A1A' : '#FFFFFF',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
          boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
        }}>
          {isInCart ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          )}
        </div>
      </div>
    </div>
  )
}
