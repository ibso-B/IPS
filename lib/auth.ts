'use client'

import { updateDb } from './mock-db'
import { supabase } from './supabase'
import { clearUserData, loadUserData } from './sync'

// Supabase Auth (email + password). Name and phone are saved to `profiles` by a DB trigger on sign-up.

export const normalizePhone = (p: string) => p.replace(/[\s-]/g, '').replace(/^\+251/, '0')

export type RegisterResult = { ok: true } | { ok: false; error: 'emailExists' | 'other'; message?: string }

export async function register(input: { name: string; email: string; phone: string; password: string }): Promise<RegisterResult> {
  const email = input.email.trim().toLowerCase()
  const name = input.name.trim()
  const phone = normalizePhone(input.phone)
  const { data, error } = await supabase.auth.signUp({ email, password: input.password, options: { data: { full_name: name, phone } } })
  if (error) return /already/i.test(error.message) ? { ok: false, error: 'emailExists' } : { ok: false, error: 'other', message: error.message }
  // With "Confirm email" on, Supabase hides existing accounts by returning a user with no identities.
  if (data.user && data.user.identities?.length === 0) return { ok: false, error: 'emailExists' }
  if (!data.session || !data.user)
    return { ok: false, error: 'other', message: 'Account created. Confirm your email, then sign in.' }
  await supabase.from('profiles').upsert({ id: data.user.id, full_name: name, phone }, { onConflict: 'id' })
  await loadUserData(data.user.id, email)
  return { ok: true }
}

export async function login(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
  if (error || !data.user) return { ok: false as const, message: error?.message }
  // Accounts created before the profile trigger existed: make sure a profile row exists.
  const meta = data.user.user_metadata ?? {}
  await supabase.from('profiles').upsert({ id: data.user.id, full_name: meta.full_name ?? null, phone: meta.phone ?? null }, { onConflict: 'id', ignoreDuplicates: true })
  const { name } = await loadUserData(data.user.id, data.user.email)
  return { ok: true as const, name: name || data.user.email?.split('@')[0] || '' }
}

export async function logout() {
  clearUserData()
  await supabase.auth.signOut()
}

export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/login` })
  return { ok: !error, simulated: false }
}

/** Partner = a normal Supabase account whose profile has role 'partner'. */
export async function partnerLogin(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
  if (error || !data.user) return false
  const { data: p } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle()
  if (p?.role !== 'partner') {
    await supabase.auth.signOut()
    return false
  }
  await loadUserData(data.user.id, data.user.email)
  updateDb((d) => {
    d.partnerSession = true
  })
  return true
}

export async function partnerLogout() {
  await logout()
}
