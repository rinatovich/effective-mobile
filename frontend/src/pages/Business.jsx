import { useState, useEffect } from 'react'
import { api } from '../api.js'

const STATUS_COLORS = {
  completed: 'var(--success)',
  pending: 'var(--warn)',
  processing: 'var(--info)',
}

export function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.orders().then(res => {
      setLoading(false)
      if (res.success) setOrders(res.orders || [])
      else setError(res.error || 'Нет доступа к заказам')
    })
  }, [])

  return (
    <div>
      <div className="section-header">
        <div>
          <div className="section-title">🛒 Заказы</div>
          <div style={{ color: 'var(--text3)', fontSize: 12, marginTop: 4 }}>
            {orders.length} заказов в вашей области видимости
          </div>
        </div>
      </div>

      {loading ? (
        <div className="empty"><span className="spinner" style={{ width: 24, height: 24, borderWidth: 3 }} /></div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : orders.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🛒</div>
          <div>Нет доступных заказов</div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Товар ID</th>
                  <th>Статус</th>
                  <th>Владелец ID</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id}>
                    <td style={{ color: 'var(--text3)' }}>{o.id}</td>
                    <td>#{o.product_id}</td>
                    <td>
                      <span style={{
                        color: STATUS_COLORS[o.status] || 'var(--text2)',
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                      }}>
                        {o.status}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text3)' }}>#{o.owner_id}</td>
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

export function ShopsPage() {
  const [shops, setShops] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.shops().then(res => {
      setLoading(false)
      if (res.success) setShops(res.shops || [])
      else setError(res.error || 'Нет доступа к магазинам')
    })
  }, [])

  return (
    <div>
      <div className="section-header">
        <div>
          <div className="section-title">🏪 Магазины</div>
          <div style={{ color: 'var(--text3)', fontSize: 12, marginTop: 4 }}>
            {shops.length} магазинов
          </div>
        </div>
      </div>

      {loading ? (
        <div className="empty"><span className="spinner" style={{ width: 24, height: 24, borderWidth: 3 }} /></div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : shops.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🏪</div>
          <div>Нет доступных магазинов</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
          {shops.map(s => (
            <div key={s.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: 15 }}>{s.name}</span>
                <span style={{ color: 'var(--text3)', fontSize: 11 }}>#{s.id}</span>
              </div>
              <div style={{ color: 'var(--text2)', fontSize: 12 }}>📍 {s.city}</div>
              <div style={{ color: 'var(--text3)', fontSize: 11 }}>Владелец #{s.owner_id}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
