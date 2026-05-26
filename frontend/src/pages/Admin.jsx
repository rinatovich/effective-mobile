import { useState, useEffect } from 'react'
import { api } from '../api.js'

const PERMS = ['read', 'read_all', 'create', 'update', 'update_all', 'delete', 'delete_all']
const PERM_LABELS = {
  read: 'Читать своё', read_all: 'Читать всё', create: 'Создавать',
  update: 'Ред. своё', update_all: 'Ред. всё', delete: 'Удалять своё', delete_all: 'Удалять всё',
}

export function RolesPage() {
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', description: '' })
  const [msg, setMsg] = useState('')

  useEffect(() => {
    api.roles().then(res => {
      if (res.success) setRoles(res.roles || [])
    })
  }, [])

  const createRole = async (e) => {
    e.preventDefault()
    const res = await api.createRole(form)
    if (res.success) {
      setMsg('Роль создана')
      setForm({ name: '', description: '' })
      setCreating(false)
      load()
    } else {
      setMsg(res.error || 'Ошибка')
    }
    setTimeout(() => setMsg(''), 3000)
  }

  const deleteRole = async (id) => {
    if (!confirm('Удалить роль?')) return
    const res = await api.deleteRole(id)
    if (res.success) load()
    else { setMsg(res.error || 'Ошибка'); setTimeout(() => setMsg(''), 3000) }
  }

  return (
    <div>
      <div className="section-header">
        <div className="section-title">🔑 Роли</div>
        <button className="btn-primary btn-sm" onClick={() => setCreating(c => !c)}>
          {creating ? '✕ Отмена' : '+ Новая роль'}
        </button>
      </div>

      {msg && <div className="alert alert-info" style={{ marginBottom: 16 }}>{msg}</div>}

      {creating && (
        <div className="card" style={{ marginBottom: 16 }}>
          <form onSubmit={createRole}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label">Название (slug)</label>
                <input placeholder="moderator" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className="form-group" style={{ flex: 2 }}>
                <label className="form-label">Описание</label>
                <input placeholder="Описание роли" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <button className="btn-primary" type="submit" style={{ flexShrink: 0 }}>Создать</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="empty"><span className="spinner" style={{ width: 24, height: 24, borderWidth: 3 }} /></div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <table>
            <thead>
              <tr><th>ID</th><th>Название</th><th>Описание</th><th>Действия</th></tr>
            </thead>
            <tbody>
              {roles.map(r => (
                <tr key={r.id}>
                  <td style={{ color: 'var(--text3)' }}>{r.id}</td>
                  <td><span className={`badge badge-${r.name}`}>{r.name}</span></td>
                  <td style={{ color: 'var(--text2)', fontSize: 12 }}>{r.description || '—'}</td>
                  <td>
                    {!['admin', 'manager', 'user', 'guest'].includes(r.name) && (
                      <button className="btn-danger btn-sm" onClick={() => deleteRole(r.id)}>Удалить</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AssignRoleBlock />
    </div>
  )
}

function AssignRoleBlock() {
  const [form, setForm] = useState({ user_id: '', role_id: '' })
  const [roles, setRoles] = useState([])
  const [msg, setMsg] = useState({ text: '', type: '' })

  useEffect(async () => {
    const res = await api.roles()
    if (res.success) setRoles(res.roles || [])
  }, [])

  const assign = async (e) => {
    e.preventDefault()
    const res = await api.assignRole({ user_id: parseInt(form.user_id), role_id: parseInt(form.role_id) })
    const type = res.success ? 'success' : 'error'
    setMsg({ text: res.message || res.error || 'Ошибка', type })
    if (res.success) setForm({ user_id: '', role_id: '' })
    setTimeout(() => setMsg({ text: '', type: '' }), 4000)
  }

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div style={{ fontWeight: 600, marginBottom: 14, fontSize: 14 }}>👥 Назначить роль пользователю</div>
      <form onSubmit={assign}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">ID пользователя</label>
            <input type="number" placeholder="2" value={form.user_id} onChange={e => setForm(f => ({ ...f, user_id: e.target.value }))} required />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Роль</label>
            <select value={form.role_id} onChange={e => setForm(f => ({ ...f, role_id: e.target.value }))} required>
              <option value="">— выбрать —</option>
              {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <button className="btn-primary" type="submit" style={{ flexShrink: 0 }}>Назначить</button>
        </div>
      </form>
      {msg.text && <div className={`alert alert-${msg.type}`} style={{ marginTop: 12 }}>{msg.text}</div>}
    </div>
  )
}

export function AccessRulesPage() {
  const [roles, setRoles] = useState([])
  const [elements, setElements] = useState([])
  const [rules, setRules] = useState([])
  const [selectedRole, setSelectedRole] = useState('')
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')

  const loadAll = async () => {
    const [rolesRes, elementsRes] = await Promise.all([api.roles(), api.elements()])
    if (rolesRes.success) setRoles(rolesRes.roles || [])
    if (elementsRes.success) setElements(elementsRes.elements || [])
    setLoading(false)
  }

  const loadRules = async (roleId) => {
    const res = await api.rules(roleId || '')
    if (res.success) setRules(res.rules || [])
  }

  useEffect(() => { loadAll() }, [])
  useEffect(() => { loadRules(selectedRole) }, [selectedRole])

  const togglePerm = async (rule, perm) => {
    const newVal = !rule[perm]
    const res = await api.updateRule(rule.id, { [perm]: newVal })
    if (res.success) {
      setRules(rs => rs.map(r => r.id === rule.id ? { ...r, [perm]: newVal } : r))
    } else {
      setMsg(res.error || 'Ошибка')
      setTimeout(() => setMsg(''), 3000)
    }
  }

  // Group rules by role
  const grouped = {}
  rules.forEach(r => {
    const rname = r.role?.name || 'unknown'
    if (!grouped[rname]) grouped[rname] = {}
    grouped[rname][r.element?.code || 'unknown'] = r
  })

  return (
    <div>
      <div className="section-header">
        <div>
          <div className="section-title">🛡️ Матрица доступа</div>
          <div style={{ color: 'var(--text3)', fontSize: 12, marginTop: 4 }}>
            Управление RBAC правилами в реальном времени
          </div>
        </div>
        <select
          value={selectedRole}
          onChange={e => setSelectedRole(e.target.value)}
          style={{ width: 'auto', padding: '6px 12px' }}
        >
          <option value="">Все роли</option>
          {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </div>

      {msg && <div className="alert alert-error" style={{ marginBottom: 16 }}>{msg}</div>}

      {loading ? (
        <div className="empty"><span className="spinner" style={{ width: 24, height: 24, borderWidth: 3 }} /></div>
      ) : (
        Object.entries(grouped).map(([roleName, elems]) => (
          <div key={roleName} className="card" style={{ marginBottom: 16, padding: 0 }}>
            <div style={{
              padding: '12px 16px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              gap: 10
            }}>
              <span className={`badge badge-${roleName}`}>{roleName}</span>
              <span style={{ color: 'var(--text3)', fontSize: 12 }}>Права доступа</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ресурс</th>
                    {PERMS.map(p => <th key={p} style={{ textAlign: 'center', fontSize: 10 }}>{PERM_LABELS[p]}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(elems).map(([elemCode, rule]) => (
                    <tr key={elemCode}>
                      <td style={{ fontWeight: 500 }}>
                        <code style={{ fontSize: 11, color: 'var(--accent)', background: 'var(--bg3)', padding: '2px 6px', borderRadius: 3 }}>
                          {elemCode}
                        </code>
                      </td>
                      {PERMS.map(p => (
                        <td key={p} style={{ textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            className="perm-check"
                            checked={!!rule[p]}
                            onChange={() => togglePerm(rule, p)}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
