import { useState, useEffect } from 'react'
import { api } from './api.js'
import AuthPage from './pages/Auth.jsx'
import ProfilePage from './pages/Profile.jsx'
import ProductsPage from './pages/Products.jsx'
import { OrdersPage, ShopsPage } from './pages/Business.jsx'
import { RolesPage, AccessRulesPage } from './pages/Admin.jsx'
import Sidebar from './components/Sidebar.jsx'
import styles from './App.module.css'

function MainContent({ tab, user, onUpdate, onLogout }) {
  switch (tab) {
    case 'products': return <ProductsPage user={user} />
    case 'orders': return <OrdersPage />
    case 'shops': return <ShopsPage />
    case 'profile': return <ProfilePage user={user} onUpdate={onUpdate} onLogout={onLogout} />
    case 'admin-roles': return <RolesPage />
    case 'admin-rules': return <AccessRulesPage />
    default: return <ProductsPage user={user} />
  }
}

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('products')

  // On mount, check if already logged in
  useEffect(() => {
    if (api.isLoggedIn()) {
      api.profile().then(res => {
        if (res.success) setUser(res.user)
        else api.clearTokens()
        setLoading(false)
      })
    } else {
      setLoading(false)
    }

    // Listen for forced logout (token expired)
    const handler = () => {
      setUser(null)
      api.clearTokens()
    }
    window.addEventListener('auth:logout', handler)
    return () => window.removeEventListener('auth:logout', handler)
  }, [])

  const handleLogin = (userData) => setUser(userData)

  const handleLogout = async () => {
    await api.logout()
    setUser(null)
    setTab('products')
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
      </div>
    )
  }

  if (!user) return <AuthPage onLogin={handleLogin} />

  return (
    <div className={styles.layout}>
      <Sidebar user={user} activeTab={tab} onTab={setTab} onLogout={handleLogout} />
      <main className={styles.main}>
        <MainContent tab={tab} user={user} onUpdate={setUser} onLogout={handleLogout} />
      </main>
    </div>
  )
}
