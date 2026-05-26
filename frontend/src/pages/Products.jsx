import { useState, useEffect } from 'react'
import { api } from '../api.js'

export default function ProductsPage({ user }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', price: '' })
  const [msg, setMsg] = useState('')

  const load = async () => {
    setLoading(true)
    const res = await api.products()
    setLoading(false)
    if (res.success) setProducts(res.products || [])
    else setError(res.error || 'Нет доступа к товарам')
  }

  useEffect(() => { load() }, [])

  const createProduct = async (e) => {
    e.preventDefault()
    const res = await api.createProduct({ name: form.name, price: parseFloat(form.price) || 0 })
    if (res.success) {
      setMsg('Товар создан (mock — не сохраняется в БД)')
      setForm({ name: '', price: '' })
      setCreating(false)
      setTimeout(() => setMsg(''), 3000)
    } else {
      setMsg(res.error || 'Ошибка')
    }
  }

  const deleteProduct = async (id) => {
    if (!confirm('Удалить товар?')) return
    const res = await api.deleteProduct(id)
    if (res.success) {
      setProducts(p => p.filter(x => x.id !== id))
    } else {
      setMsg(res.error || 'Нет прав на удаление')
      setTimeout(() => setMsg(''), 3000)
    }
  }

  const canCreate = ['admin', 'manager', 'user'].includes(user?.role)
  const canDelete = ['admin'].includes(user?.role)

  return (
    <div>
      <div className="section-header">
        <div>
          <div className="section-title">📦 Товары</div>
          <div style={{ color: 'var(--text3)', fontSize: 12, marginTop: 4 }}>
            {products.length} позиций доступно для вашей роли
          </div>
        </div>
        {canCreate && (
          <button className="btn-primary btn-sm" onClick={() => setCreating(c => !c)}>
            {creating ? '✕ Отмена' : '+ Новый товар'}
          </button>
        )}
      </div>

      {msg && <div className={`alert ${msg.includes('mock') ? 'alert-info' : 'alert-error'}`} style={{ marginBottom: 16 }}>{msg}</div>}

      {creating && (
        <div className="card" style={{ marginBottom: 16 }}>
          <form onSubmit={createProduct}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
              <div className="form-group" style={{ flex: 2 }}>
                <label className="form-label">Название</label>
                <input placeholder="Название товара" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label">Цена ($)</label>
                <input type="number" step="0.01" placeholder="0.00" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
              </div>
              <button className="btn-primary" type="submit" style={{ flexShrink: 0, marginBottom: 1 }}>Создать</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="empty"><span className="spinner" style={{ width: 24, height: 24, borderWidth: 3 }} /></div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : products.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">📦</div>
          <div>Нет доступных товаров</div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Название</th>
                  <th>Цена</th>
                  <th>Владелец ID</th>
                  {canDelete && <th>Действия</th>}
                </tr>
              </thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id}>
                    <td style={{ color: 'var(--text3)' }}>{p.id}</td>
                    <td style={{ fontWeight: 500 }}>{p.name}</td>
                    <td style={{ color: 'var(--accent)' }}>${p.price?.toFixed(2)}</td>
                    <td style={{ color: 'var(--text3)' }}>#{p.owner_id}</td>
                    {canDelete && (
                      <td>
                        <button className="btn-danger btn-sm" onClick={() => deleteProduct(p.id)}>Удалить</button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
