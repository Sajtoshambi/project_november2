import { reactive } from 'vue'

const saved = (() => {
  try {
    return JSON.parse(localStorage.getItem('auth') || 'null')
  } catch {
    return null
  }
})()

export const auth = reactive({
  token: saved?.token || null,
  user: saved?.user || null,
  get isAdmin() {
    return this.user?.role === 'admin'
  },
  set(token, user) {
    this.token = token
    this.user = user
    localStorage.setItem('auth', JSON.stringify({ token, user }))
  },
  clear() {
    this.token = null
    this.user = null
    localStorage.removeItem('auth')
  },
})
