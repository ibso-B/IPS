import type { Contact } from '@/types'
import { uid, updateDb } from './mock-db'

export function addContact(c: Omit<Contact, 'id'>) {
  updateDb((d) => {
    d.contacts.push({ ...c, id: uid() })
  })
}

export function updateContact(id: string, c: Omit<Contact, 'id'>) {
  updateDb((d) => {
    d.contacts = d.contacts.map((x) => (x.id === id ? { ...c, id } : x))
  })
}

export function removeContact(id: string) {
  updateDb((d) => {
    d.contacts = d.contacts.filter((x) => x.id !== id)
  })
}
