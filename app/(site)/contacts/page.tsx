'use client'

import { useState } from 'react'
import { Pencil, Phone, Plus, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { AuthGuard } from '@/components/layout/auth-guard'
import { validPhone } from '@/components/auth/auth-forms'
import { Button, Card, ConfirmModal, EmptyState, Field, Modal, PageHeader } from '@/components/ui/kit'
import { addContact, removeContact, updateContact } from '@/lib/contacts'
import { useT, type TKey } from '@/lib/i18n'
import { useDb } from '@/lib/mock-db'
import type { Contact } from '@/types'

function ContactForm({ initial, onDone }: { initial?: Contact; onDone: () => void }) {
  const { t } = useT()
  const [f, setF] = useState({ name: initial?.name ?? '', phone: initial?.phone ?? '', relation: initial?.relation ?? '' })
  const [err, setErr] = useState<Record<string, TKey | null>>({})
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        const n = { name: f.name.trim().length < 2 ? ('val.name' as TKey) : null, phone: !f.phone ? ('val.required' as TKey) : !validPhone(f.phone) ? ('val.phone' as TKey) : null }
        setErr(n)
        if (n.name || n.phone) return
        const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : String(e))
        if (initial) updateContact(initial.id, f).then(() => toast.success(t('contacts.updated')), fail)
        else addContact(f).then(() => toast.success(t('contacts.added')), fail)
        onDone()
      }}
    >
      <Field label={t('contacts.name')} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={err.name && t(err.name)} autoFocus />
      <Field label={t('contacts.phone')} hint={t('auth.phoneHint')} type="tel" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} error={err.phone && t(err.phone)} />
      <Field label={`${t('contacts.relation')} (${t('common.optional')})`} hint={t('contacts.relationHint')} value={f.relation} onChange={(e) => setF({ ...f, relation: e.target.value })} />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDone}>
          {t('common.cancel')}
        </Button>
        <Button type="submit">{t('common.save')}</Button>
      </div>
    </form>
  )
}

function Contacts() {
  const { t } = useT()
  const { contacts } = useDb()
  const [editing, setEditing] = useState<Contact | 'new' | null>(null)
  const [removing, setRemoving] = useState<Contact | null>(null)
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <PageHeader title={t('contacts.title')} subtitle={t('contacts.subtitle')}>
        {contacts.length > 0 && (
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden="true" />
            {t('contacts.add')}
          </Button>
        )}
      </PageHeader>
      {contacts.length === 0 ? (
        <EmptyState icon={<Users className="size-7" />} title={t('contacts.empty')} description={t('contacts.emptyDesc')}>
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden="true" />
            {t('contacts.add')}
          </Button>
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {contacts.map((c) => (
            <li key={c.id}>
              <Card className="flex items-center gap-4 p-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-lg font-bold text-primary" aria-hidden="true">
                  {c.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-bold">{c.name}</span>
                  <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Phone className="size-3.5" aria-hidden="true" />
                    {c.phone}
                    {c.relation && ` · ${c.relation}`}
                  </span>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setEditing(c)} aria-label={`${t('common.edit')} ${c.name}`}>
                  <Pencil className="size-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setRemoving(c)} aria-label={`${t('common.remove')} ${c.name}`}>
                  <Trash2 className="size-4 text-emergency" />
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? t('contacts.addTitle') : t('contacts.editTitle')}>
        {editing !== null && <ContactForm key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
      <ConfirmModal
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) removeContact(removing.id).catch((e) => toast.error(e instanceof Error ? e.message : String(e)))
          toast(t('contacts.removed'))
        }}
        title={t('contacts.removeTitle')}
        description={t('contacts.removeDesc', { name: removing?.name ?? '' })}
        confirmLabel={t('common.remove')}
        variant="emergency"
      />
    </div>
  )
}

export default function Page() {
  return (
    <AuthGuard>
      <Contacts />
    </AuthGuard>
  )
}
