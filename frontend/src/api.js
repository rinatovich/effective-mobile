const BASE = '/api'

function getTokens() {
  try {
    return {
      access: localStorage.getItem('access_token'),
      refresh: localStorage.getItem('refresh_token'),
    }
  } catch { return { access: null, refresh: null } }
}

function setTokens(access, refresh) {
  localStorage.setItem('access_token', access)
  if (refresh) localStorage.setItem('refresh_token', refresh)
}

function clearTokens() {
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
}

async function refreshAccessToken() {
  const { refresh } = getTokens()
  if (!refresh) return false
  try {
    const res = await fetch(`${BASE}/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refresh }),
    })
    const data = await res.json()
    if (data.success && data.access_token) {
      setTokens(data.access_token, null)
      return true
    }
    clearTokens()
    return false
  } catch {
    return false
  }
}

async function request(method, path, body = null, retry = true) {
  const { access } = getTokens()
  const headers = { 'Content-Type': 'application/json' }
  if (access) headers['Authorization'] = `Bearer ${access}`

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null,
  })

  if (res.status === 401 && retry) {
    const ok = await refreshAccessToken()
    if (ok) return request(method, path, body, false)
    clearTokens()
    window.dispatchEvent(new Event('auth:logout'))
    return { success: false, error: 'Сессия истекла. Войдите снова.' }
  }

  return res.json().catch(() => ({ success: false, error: 'Ошибка сервера' }))
}

export const api = {
  // Auth
  register: (data) => request('POST', '/auth/register/', data),
  login: async (data) => {
    const res = await request('POST', '/auth/login/', data)
    if (res.success) setTokens(res.access_token, res.refresh_token)
    return res
  },
  logout: async () => {
    const { refresh } = getTokens()
    const res = await request('POST', '/auth/logout/', { refresh_token: refresh })
    clearTokens()
    return res
  },
  profile: () => request('GET', '/auth/profile/'),
  updateProfile: (data) => request('PATCH', '/auth/profile/', data),
  changePassword: (data) => request('POST', '/auth/change-password/', data),
  deleteAccount: () => request('DELETE', '/auth/delete/'),

  // Business
  products: () => request('GET', '/business/products/'),
  product: (id) => request('GET', `/business/products/${id}/`),
  createProduct: (data) => request('POST', '/business/products/', data),
  updateProduct: (id, data) => request('PATCH', `/business/products/${id}/`, data),
  deleteProduct: (id) => request('DELETE', `/business/products/${id}/`),
  orders: () => request('GET', '/business/orders/'),
  shops: () => request('GET', '/business/shops/'),

  // Permissions (admin)
  roles: () => request('GET', '/permissions/roles/'),
  createRole: (data) => request('POST', '/permissions/roles/', data),
  updateRole: (id, data) => request('PATCH', `/permissions/roles/${id}/`, data),
  deleteRole: (id) => request('DELETE', `/permissions/roles/${id}/`),
  elements: () => request('GET', '/permissions/elements/'),
  rules: (roleId) => request('GET', `/permissions/rules/${roleId ? `?role_id=${roleId}` : ''}`),
  updateRule: (id, data) => request('PATCH', `/permissions/rules/${id}/`, data),
  assignRole: (data) => request('POST', '/permissions/assign-role/', data),

  isLoggedIn: () => !!getTokens().access,
  clearTokens,
}
