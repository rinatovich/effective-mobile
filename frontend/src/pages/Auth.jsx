import { useState } from 'react'
import { api } from '../api.js'
import styles from './Auth.module.css'

function LoginForm({ onSuccess }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const demoUsers = [
    { email: 'admin@example.com', password: 'Admin123!', role: 'admin' },
    { email: 'manager@example.com', password: 'Manager123!', role: 'manager' },
    { email: 'user@example.com', password: 'User1234!', role: 'user' },
    { email: 'guest@example.com', password: 'Guest123!', role: 'guest' },
  ]

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await api.login(form)
    setLoading(false)
    if (res.success) onSuccess(res.user)
    else setError(res.error || 'Ошибка входа')
  }

  return (
    <form onSubmit={submit}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="form-group">
          <label className="form-label">Email</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label">Пароль</label>
          <input
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
            required
          />
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <button className="btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
          {loading ? <><span className="spinner" />Вход...</> : 'Войти'}
        </button>
      </div>

      <div className={styles.demoBlock}>
        <div className={styles.demoLabel}>Тестовые аккаунты</div>
        <div className={styles.demoGrid}>
          {demoUsers.map(u => (
            <button
              key={u.role}
              type="button"
              className={styles.demoBtn}
              onClick={() => setForm({ email: u.email, password: u.password })}
            >
              <span className={`badge badge-${u.role}`}>{u.role}</span>
              <span style={{ color: 'var(--text3)', fontSize: 11 }}>{u.email}</span>
            </button>
          ))}
        </div>
      </div>
    </form>
  )
}

function RegisterForm({ onSwitch }) {
  const [form, setForm] = useState({
    last_name: '', first_name: '', patronymic: '',
    email: '', password: ''
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await api.register(form)
    setLoading(false)
    if (res.success) {
      setSuccess('Регистрация успешна! Войдите в систему.')
      setTimeout(onSwitch, 1500)
    } else {
      const errs = res.errors || {}
      const msg = Object.values(errs).flat().join(' ') || res.error || 'Ошибка регистрации'
      setError(msg)
    }
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  return (
    <form onSubmit={submit}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Фамилия *</label>
            <input placeholder="Иванов" value={form.last_name} onChange={set('last_name')} required />
          </div>
          <div className="form-group">
            <label className="form-label">Имя *</label>
            <input placeholder="Иван" value={form.first_name} onChange={set('first_name')} required />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Отчество</label>
          <input placeholder="Иванович" value={form.patronymic} onChange={set('patronymic')} />
        </div>
        <div className="form-group">
          <label className="form-label">Email *</label>
          <input type="email" placeholder="you@example.com" value={form.email} onChange={set('email')} required />
        </div>
        <div className="form-group">
          <label className="form-label">Пароль *</label>
          <input type="password" placeholder="Мин. 8 символов" value={form.password} onChange={set('password')} required />
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}
        <button className="btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
          {loading ? <><span className="spinner" />Регистрация...</> : 'Зарегистрироваться'}
        </button>
      </div>
    </form>
  )
}

export default function AuthPage({ onLogin }) {
  const [tab, setTab] = useState('login')

  return (
    <div className={styles.wrap}>
      <div className={styles.grid} />
      <div className={styles.box}>
        <div className={styles.logo}>
          <span className={styles.logoDot} />
          <span className={styles.logoText}>Effective<span style={{ color: 'var(--accent)' }}>Mobile</span></span>
        </div>
        <div className={styles.subtitle}>Auth & RBAC System</div>

        <div className={styles.tabs}>
          <button className={`${styles.tab} ${tab === 'login' ? styles.tabActive : ''}`} onClick={() => setTab('login')}>
            Вход
          </button>
          <button className={`${styles.tab} ${tab === 'register' ? styles.tabActive : ''}`} onClick={() => setTab('register')}>
            Регистрация
          </button>
        </div>

        {tab === 'login'
          ? <LoginForm onSuccess={onLogin} />
          : <RegisterForm onSwitch={() => setTab('login')} />
        }
      </div>
    </div>
  )
}
