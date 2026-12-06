import { auth } from './auth.js'

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth.token) headers.Authorization = `Bearer ${auth.token}`

  let res
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch {
    throw new Error('A szerver nem érhető el.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    if (res.status === 401 && auth.token) auth.clear()
    throw new Error(data.error || 'Ismeretlen hiba történt.')
  }
  return data
}

export function formatRange(start, end) {
  const s = new Date(start)
  const e = new Date(end)
  const day = s.toLocaleDateString('hu-HU', { month: 'long', day: 'numeric', weekday: 'short' })
  const t = (d) => d.toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' })
  return `${day}, ${t(s)}–${t(e)}`
}
