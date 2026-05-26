import styles from './Sidebar.module.css'

const NAV = [
  { id: 'products', label: 'Товары', icon: '📦' },
  { id: 'orders', label: 'Заказы', icon: '🛒' },
  { id: 'shops', label: 'Магазины', icon: '🏪' },
  { id: 'profile', label: 'Профиль', icon: '👤' },
]

const ADMIN_NAV = [
  { id: 'admin-roles', label: 'Роли', icon: '🔑' },
  { id: 'admin-rules', label: 'Права доступа', icon: '🛡️' },
]

export default function Sidebar({ user, activeTab, onTab, onLogout }) {
  const isAdmin = user?.role === 'admin'

  return (
    <nav className={styles.sidebar}>
      <div className={styles.brand}>
        <span className={styles.dot} />
        <span className={styles.brandText}>
          Effective<span>Mobile</span>
        </span>
      </div>

      <div className={styles.userCard}>
        <div className={styles.avatar}>
          {(user?.first_name?.[0] || 'U').toUpperCase()}
        </div>
        <div>
          <div className={styles.userName}>{user?.first_name} {user?.last_name}</div>
          <span className={`badge badge-${user?.role}`}>{user?.role || '—'}</span>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionLabel}>Бизнес</div>
        {NAV.map(item => (
          <button
            key={item.id}
            className={`${styles.navItem} ${activeTab === item.id ? styles.active : ''}`}
            onClick={() => onTab(item.id)}
          >
            <span className={styles.icon}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </div>

      {isAdmin && (
        <div className={styles.section}>
          <div className={styles.sectionLabel}>Администрирование</div>
          {ADMIN_NAV.map(item => (
            <button
              key={item.id}
              className={`${styles.navItem} ${activeTab === item.id ? styles.active : ''}`}
              onClick={() => onTab(item.id)}
            >
              <span className={styles.icon}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
      )}

      <div className={styles.footer}>
        <button className={`btn-ghost ${styles.logoutBtn}`} onClick={onLogout}>
          <span>→</span> Выйти
        </button>
      </div>
    </nav>
  )
}
