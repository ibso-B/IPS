import { getDb, uid, updateDb } from './mock-db'

// Mock auth. Replace bodies with Supabase Auth calls; keep the signatures.

const wait = (ms = 400) => new Promise((r) => setTimeout(r, ms))
export const normalizePhone = (p: string) => p.replace(/[\s-]/g, '').replace(/^\+251/, '0')

export async function register(input: { name: string; email: string; phone: string; password: string }) {
  await wait()
  const phone = normalizePhone(input.phone)
  const email = input.email.trim().toLowerCase()
  if (getDb().users.some((u) => u.phone === phone)) return { ok: false as const, error: 'exists' as const }
  if (getDb().users.some((u) => u.email === email)) return { ok: false as const, error: 'emailExists' as const }
  const id = uid()
  updateDb((d) => {
    d.users.push({ id, name: input.name.trim(), email, phone, password: input.password })
    d.sessionUserId = id
  })
  return { ok: true as const }
}

export async function login(phone: string, password: string) {
  await wait()
  const user = getDb().users.find((u) => u.phone === normalizePhone(phone) && u.password === password)
  if (!user) return { ok: false as const }
  updateDb((d) => {
    d.sessionUserId = user.id
  })
  return { ok: true as const, name: user.name }
}

export function logout() {
  updateDb((d) => {
    d.sessionUserId = null
  })
}

export async function requestPasswordReset(_phone: string) {
  await wait(600)
  return { ok: true as const, simulated: true }
}

export async function partnerLogin(email: string, password: string) {
  await wait()
  const ok = email.trim().toLowerCase() === 'partner@dimts.demo' && password === 'partner123'
  if (ok)
    updateDb((d) => {
      d.partnerSession = true
    })
  return ok
}

export function partnerLogout() {
  updateDb((d) => {
    d.partnerSession = false
  })
}
