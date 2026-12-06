import { useState, useEffect } from 'react'

export default function EditProductModal({
  editingProduct, setEditingProduct, handleEditSubmit, isDark, editImagePreview, setEditImagePreview, 
  setEditImageFile, editVariety, setEditVariety, VARIETIES, editVarietyCustom, setEditVarietyCustom,
  editProcess, setEditProcess, PROCESSES, editProcessCustom, setEditProcessCustom, editIsOffer, 
  setEditIsOffer, saving, handlePriceInputChange, bulkEnabled, whitelabelEnabled
}) {
  const [productType, setProductType] = useState('RETAIL')
  
  useEffect(() => {
    if (editingProduct) {
      setProductType(editingProduct.product_type || 'RETAIL')
    }
  }, [editingProduct])

  if (!editingProduct) return null;
  return (
    <>
      {/* Modal Edit */}
      {editingProduct && (
        <div style={{
          position: 'absolute', inset: 0, zIndex: 200, background: isDark ? 'rgba(0,0,0,0.65)' : 'rgba(0,0,0,0.25)',
          backdropFilter: 'blur(8px)', padding: '0.6rem', overflowY: 'auto', display: 'flex', alignItems: 'flex-end'
        }}>
          <div style={{
            background: 'linear-gradient(145deg, var(--bg-card), var(--bg-card-2))',
            border: '1px solid var(--glass-border)', borderRadius: 'var(--r-xl)',
            padding: '1.1rem', width: '100%', margin: 'auto', maxWidth: 420,
            animation: 'slideUp 0.3s var(--spring)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h2 style={{ fontFamily: 'var(--font-montserrat), sans-serif', fontSize: '1.1rem', color: 'var(--text-primary)', fontWeight: 800, letterSpacing: '0.04em' }}>Editar Variedad</h2>
              <button type="button" onClick={() => setEditingProduct(null)} style={{
                background: 'var(--glass)', border: '1px solid var(--glass-border)', color: 'var(--text-muted)',
                width: 32, height: 32, borderRadius: '50%', cursor: 'pointer'
              }}>×</button>
            </div>
            
            <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              
              {/* Pestañas de Tipo de Producto */}
              <div style={{ display: 'flex', width: '100%', background: 'transparent', borderBottom: '1px solid var(--glass-border)', marginBottom: '0.5rem' }}>
                <button 
                  type="button"
                  onClick={() => setProductType('RETAIL')}
                  style={{
                    flex: 1,
                    background: productType === 'RETAIL' ? 'var(--text-primary)' : 'transparent',
                    border: 'none',
                    color: productType === 'RETAIL' ? 'var(--bg)' : 'var(--text-primary)',
                    borderRadius: '16px 16px 0 0',
                    padding: '0.8rem 0.5rem', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.75rem', fontWeight: 600,
                    transition: 'all 0.2s', whiteSpace: 'nowrap'
                  }}
                >
                  Café Retail
                </button>
                {bulkEnabled && (
                  <button 
                    type="button"
                    onClick={() => setProductType('BULK')}
                    style={{
                      flex: 1,
                      background: productType === 'BULK' ? 'var(--text-primary)' : 'transparent',
                      border: 'none',
                      color: productType === 'BULK' ? 'var(--bg)' : 'var(--text-primary)',
                      borderRadius: '16px 16px 0 0',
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
                    type="button"
                    onClick={() => setProductType('WHITELABEL')}
                    style={{
                      flex: 1,
                      background: productType === 'WHITELABEL' ? 'var(--text-primary)' : 'transparent',
                      border: 'none',
                      color: productType === 'WHITELABEL' ? 'var(--bg)' : 'var(--text-primary)',
                      borderRadius: '16px 16px 0 0',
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
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', animation: 'fadeIn 0.3s ease' }}>
                <input type="hidden" name="productType" value={productType} />
                {/* Image Upload Box */}
                    <div className="field" style={{ alignItems: 'center', marginBottom: '0.4rem' }}>
                      <div style={{
                        width: '180px', height: '180px', border: '2px dashed var(--glass-border)', borderRadius: 'var(--r-md)',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', position: 'relative', overflow: 'hidden', background: 'var(--glass)', transition: 'var(--t)',
                      }}
                      onClick={() => document.getElementById('image-upload-input-edit').click()}
                      >
                        {(editImagePreview || editingProduct.image_url) ? (
                          <>
                            <img src={editImagePreview || editingProduct.image_url} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            <button 
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setEditImagePreview(null); setEditImageFile(null); editingProduct.image_url = null; }}
                              style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', background: 'rgba(0,0,0,0.6)', border: 'none', color: '#fff', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem' }}
                            >×</button>
                          </>
                        ) : (
                          <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)' }}>
                            <span style={{ fontSize: '1.8rem', display: 'block', marginBottom: '0.4rem' }}>📷</span>
                            <span style={{ fontSize: '0.7rem', fontWeight: 700, display: 'block' }}>Cargar Imagen</span>
                          </div>
                        )}
                        <input type="file" id="image-upload-input-edit" accept="image/*" style={{ display: 'none' }} 
                          onChange={(e) => {
                            const file = e.target.files[0]
                            if (file) { setEditImageFile(file); setEditImagePreview(URL.createObjectURL(file)); }
                          }}
                        />
                      </div>
                    </div>

                    <div className="field"><label>Caficultor</label><input name="name" required defaultValue={editingProduct.name} /></div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                      <div className="field"><label>Finca/Lote</label><input name="lot" required defaultValue={editingProduct.lot} /></div>
                      <div className="field"><label>Fecha de Tostión</label><input name="roastDate" type="date" defaultValue={editingProduct.roast_date || ''} /></div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                      <div className="field">
                        <label>Variedad</label>
                        <select value={editVariety} onChange={e => setEditVariety(e.target.value)} required>
                          <option value="" disabled>Selecciona</option>
                          {VARIETIES.map(v => <option key={v} value={v}>{v}</option>)}
                          <option value="Otro">Otro...</option>
                        </select>
                        {editVariety === 'Otro' && <input type="text" value={editVarietyCustom} onChange={e => setEditVarietyCustom(e.target.value)} placeholder="Especificar" style={{ marginTop: '0.4rem' }} required autoFocus />}
                      </div>
                      <div className="field">
                        <label>Proceso</label>
                        <select value={editProcess} onChange={e => setEditProcess(e.target.value)} required>
                          <option value="" disabled>Selecciona</option>
                          {PROCESSES.map(p => <option key={p} value={p}>{p}</option>)}
                          <option value="Otro">Otro...</option>
                        </select>
                        {editProcess === 'Otro' && <input type="text" value={editProcessCustom} onChange={e => setEditProcessCustom(e.target.value)} placeholder="Especificar" style={{ marginTop: '0.4rem' }} required autoFocus />}
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                      <div className="field"><label>Región</label><input name="region" required defaultValue={editingProduct.region} /></div>
                      <div className="field"><label>Altura (msnm)</label><input name="altitude" required defaultValue={editingProduct.altitude.replace(' msnm', '')} /></div>
                    </div>
                    
                    <div className="field" style={{ marginTop: '0.5rem' }}><label>Notas de cata</label><textarea name="notes" rows={2} defaultValue={editingProduct.notes} /></div>
                    
                    <hr style={{ border: 'none', borderTop: '1px dashed var(--glass-border)', margin: '1rem 0' }} />
                    <h3 style={{ fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Precios e Inventario</h3>

                    {productType === 'RETAIL' ? (
                      <>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                          <div className="field"><label>Precio Drip 12g</label><input name="price12" type="text" inputMode="numeric" onChange={handlePriceInputChange} defaultValue={editingProduct.price_12 ? new Intl.NumberFormat('es-CO').format(editingProduct.price_12) : ''} /></div>
                          <div className="field"><label>Precio 250g</label><input name="price250" type="text" inputMode="numeric" onChange={handlePriceInputChange} defaultValue={editingProduct.price_250 ? new Intl.NumberFormat('es-CO').format(editingProduct.price_250) : ''} /></div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                          <div className="field"><label>Precio 340g</label><input name="price340" type="text" inputMode="numeric" onChange={handlePriceInputChange} defaultValue={editingProduct.price_340 ? new Intl.NumberFormat('es-CO').format(editingProduct.price_340) : ''} /></div>
                          <div className="field"><label>Precio 500g</label><input name="price500" type="text" inputMode="numeric" onChange={handlePriceInputChange} defaultValue={editingProduct.price_500 ? new Intl.NumberFormat('es-CO').format(editingProduct.price_500) : ''} /></div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                          <div className="field"><label>Precio 2500g</label><input name="price2500" type="text" inputMode="numeric" onChange={handlePriceInputChange} defaultValue={editingProduct.price_2500 ? new Intl.NumberFormat('es-CO').format(editingProduct.price_2500) : ''} /></div>
                          <div className="field"><label>Inventario (kg)</label><input name="inventoryKg" type="number" step="0.1" required defaultValue={editingProduct.inventory_kg} /></div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
                          <div className="field"><label>Precio por Kilo</label><input name="pricePerKg" type="text" inputMode="numeric" required onChange={handlePriceInputChange} defaultValue={editingProduct.price_per_kg ? editingProduct.price_per_kg.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''} /></div>
                          <div className="field"><label>Pedido Mínimo (Kg)</label><input name="minWeightKg" type="number" min="1" required defaultValue={editingProduct.min_weight_kg || 5} /></div>
                        </div>
                        <div className="field"><label>Inventario Total (kg)</label><input name="inventoryKg" type="number" step="0.1" required defaultValue={editingProduct.inventory_kg} /></div>
                      </>
                    )}
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.5rem' }}>
                      <input type="checkbox" checked={editIsOffer} onChange={e => setEditIsOffer(e.target.checked)} style={{ width: 18, height: 18, accentColor: 'var(--green)' }} />
                      <label style={{ fontSize: '0.8rem' }}>Marcar en oferta</label>
                    </div>
                    
                    {editIsOffer && (
                      <div className="field"><label>Descuento (%)</label><input name="discount" type="number" min="1" max="100" defaultValue={Math.round((editingProduct.offer_discount || 0.1) * 100)} /></div>
                    )}

                    <button type="submit" className="btn-primary" disabled={saving} style={{ marginTop: '1rem', background: 'var(--text-primary)', color: 'var(--bg)', border: 'none', padding: '0.9rem' }}>
                      {saving ? 'Guardando...' : 'Guardar Cambios'}
                    </button>
                  </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
