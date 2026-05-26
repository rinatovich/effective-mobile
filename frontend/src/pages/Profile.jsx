import { useState } from 'react'
import { api } from '../api.js'

export default function ProfilePage({ user, onUpdate, onLogout }) {
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    first_name: user.first_name || '',
    last_name: user.last_name || '',
    patronymic: user.patronymic || '',
    email: user.email || '',
  })
  const [pwForm, setPwForm] = useState({ old_password: '', new_password: '' })
  const [msg, setMsg] = useState({ text: '', type: '' })
  const [loading, setLoading] = useState(false)

  const flash = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: '' }), 4000)
  }

  const saveProfile = async (e) => {
    e.preventDefault()
    setLoading(true)
    const res = await api.updateProfile(form)
    setLoading(false)
    if (res.success) {
      onUpdate(res.user)
      setEditing(false)
      flash('Профиль обновлён')
    } else {
      flash(res.error || 'Ошибка обновления', 'error')
    }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    setLoading(true)
    const res = await api.changePassword(pwForm)
    setLoading(false)
    if (res.success) {
      flash('Пароль изменён. Выполните вход заново.')
      setPwForm({ old_password: '', new_password: '' })
      setTimeout(onLogout, 2000)
    } else {
      flash(res.error || 'Ошибка смены пароля', 'error')
    }
  }

  const set = (s, k) => (e) => s(f => ({ ...f, [k]: e.target.value }))

  return (
    <div style={{ maxWidth: 600 }}>
      <div className="section-title" style={{ marginBottom: 20 }}>👤 Профиль</div>

      {msg.text && (
        <div className={`alert alert-${msg.type}`} style={{ marginBottom: 16 }}>
          {msg.text}
        </div>
      )}

      {/* Profile card */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 50, height: 50, borderRadius: '50%',
              background: 'var(--accent)22', border: '1px solid var(--accent)44',
              color: 'var(--accent)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontSize: 20, fontWeight: 700
            }}>
              {(user.first_name?.[0] || 'U').toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{user.last_name} {user.first_name} {user.patronymic}</div>
              <div style={{ color: 'var(--text3)', fontSize: 12, marginTop: 2 }}>{user.email}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className={`badge badge-${user.role}`}>{user.role || 'no role'}</span>
            <button className="btn-ghost btn-sm" onClick={() => setEditing(e => !e)}>
              {editing ? 'Отмена' : 'Изменить'}
            </button>
          </div>
        </div>

        {editing ? (
          <form onSubmit={saveProfile}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Фамилия</label>
                  <input value={form.last_name} onChange={set(setForm, 'last_name')} />
                </div>
                <div className="form-group">
                  <label className="form-label">Имя</label>
                  <input value={form.first_name} onChange={set(setForm, 'first_name')} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Отчество</label>
                <input value={form.patronymic} onChange={set(setForm, 'patronymic')} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" value={form.email} onChange={set(setForm, 'email')} />
              </div>
              <button className="btn-primary" type="submit" disabled={loading} style={{ alignSelf: 'flex-start' }}>
                {loading ? <><span className="spinner" /> Сохранение...</> : 'Сохранить'}
              </button>
            </div>
          </form>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              ['Фамилия', user.last_name],
              ['Имя', user.first_name],
              ['Отчество', user.patronymic || '—'],
              ['Email', user.email],
              ['Роль', user.role || '—'],
              ['ID', user.id],
            ].map(([k, v]) => (
              <div key={k}>
                <div style={{ color: 'var(--text3)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>{k}</div>
                <div style={{ fontSize: 13 }}>{v}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Change password */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 600, marginBottom: 16, fontSize: 14 }}>🔒 Смена пароля</div>
        <form onSubmit={changePassword}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Текущий пароль</label>
              <input type="password" value={pwForm.old_password} onChange={set(setPwForm, 'old_password')} required />
            </div>
            <div className="form-group">
              <label className="form-label">Новый пароль</label>
              <input type="password" value={pwForm.new_password} onChange={set(setPwForm, 'new_password')} required />
            </div>
            <button className="btn-ghost" type="submit" disabled={loading} style={{ alignSelf: 'flex-start' }}>
              Изменить пароль
            </button>
          </div>
        </form>
      </div>

      {/* Danger zone */}
      <div className="card" style={{ borderColor: 'var(--danger)44' }}>
        <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 14, color: 'var(--danger)' }}>⚠️ Опасная зона</div>
        <div style={{ color: 'var(--text3)', fontSize: 12, marginBottom: 12 }}>
          Деактивация аккаунта — необратимое действие. Все сессии будут завершены.
        </div>
        <button className="btn-danger btn-sm" onClick={async () => {
          if (!confirm('Деактивировать аккаунт? Это необратимо!')) return
          await api.deleteAccount()
          onLogout()
        }}>
          Деактивировать аккаунт
        </button>
      </div>
    </div>
  )
}
