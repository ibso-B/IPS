'use client'

import type { Contact } from '@/types'
import { updateDb } from './mock-db'
import { currentUserId, supabase } from './supabase'

// Trusted contacts live in Supabase (trusted_contacts, owner-only by RLS).

async function reload() {
  const id = await currentUserId()
  if (!id) return
  const { data } = await supabase.from('trusted_contacts').select('id, name, phone, relation').eq('user_id', id).order('created_at')
  updateDb((d) => {
    d.contacts = (data ?? []).map((c) => ({ id: c.id, name: c.name ?? '', phone: c.phone ?? '', relation: c.relation ?? '' }))
  })
}

export async function addContact(c: Omit<Contact, 'id'>) {
  const user_id = await currentUserId()
  if (!user_id) throw new Error('Please sign in again.')
  const { error } = await supabase.from('trusted_contacts').insert({ user_id, name: c.name.trim(), phone: c.phone.trim(), relation: c.relation.trim() || null })
  if (error) throw new Error(error.message)
  await reload()
}

export async function updateContact(id: string, c: Omit<Contact, 'id'>) {
  const { error } = await supabase.from('trusted_contacts').update({ name: c.name.trim(), phone: c.phone.trim(), relation: c.relation.trim() || null }).eq('id', id)
  if (error) throw new Error(error.message)
  await reload()
}

export async function removeContact(id: string) {
  const { error } = await supabase.from('trusted_contacts').delete().eq('id', id)
  if (error) throw new Error(error.message)
  await reload()
}
