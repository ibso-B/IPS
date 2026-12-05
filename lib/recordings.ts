'use client'

import { useSyncExternalStore } from 'react'
import { getDb, uid, updateDb } from './mock-db'
import { currentUserId, supabase } from './supabase'

// Consent-only audio recording. On stop, the audio goes to the private Supabase Storage
// bucket "recordings" (folder = user id), with a SHA-256 hash and timestamps in the recordings table.

async function sha256(blob: Blob) {
  const h = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Uploads the audio; returns the recordings row id, or null if it could not be stored. */
async function upload(blob: Blob, caseCode: string, fileName: string, startedAt: number) {
  const alertId = getDb().cases.find((c) => c.code === caseCode)?.id
  const userId = await currentUserId()
  if (!alertId || !userId || blob.size === 0) return null
  const path = `${userId}/${fileName}`
  const { error } = await supabase.storage.from('recordings').upload(path, blob, { contentType: blob.type || 'audio/webm' })
  if (error) {
    console.error('Audio upload failed:', error.message)
    return null
  }
  const { data } = await supabase
    .from('recordings')
    .insert({ alert_id: alertId, file_path: path, sha256: await sha256(blob), started_at: new Date(startedAt).toISOString(), ended_at: new Date().toISOString() })
    .select('id')
    .single()
  return data?.id ?? null
}

type RecState = { status: 'idle' | 'recording' | 'uploading'; startedAt: number | null; caseCode: string | null; simulated: boolean }

let state: RecState = { status: 'idle', startedAt: null, caseCode: null, simulated: false }
let recorder: MediaRecorder | null = null
let stream: MediaStream | null = null
let chunks: Blob[] = []
const subs = new Set<() => void>()
/** Session-only playback URLs (never persisted). */
export const playbackUrls = new Map<string, string>()

const set = (s: Partial<RecState>) => {
  state = { ...state, ...s }
  subs.forEach((f) => f())
}

export async function startRecording(caseCode: string) {
  if (state.status !== 'idle') return
  chunks = []
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    recorder = new MediaRecorder(stream)
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    recorder.start()
    set({ status: 'recording', startedAt: Date.now(), caseCode, simulated: false })
  } catch {
    set({ status: 'recording', startedAt: Date.now(), caseCode, simulated: true })
  }
}

export function stopActiveRecording(): Promise<string | null> {
  if (state.status !== 'recording' || !state.caseCode) return Promise.resolve(null)
  const { caseCode, startedAt, simulated } = state
  const durationSec = Math.max(1, Math.round((Date.now() - (startedAt ?? Date.now())) / 1000))
  const id = uid()
  set({ status: 'uploading' })

  const finish = async () => {
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    const blob = chunks.length ? new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' }) : null
    recorder = null
    const ts = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)
    const fileName = `${caseCode}_${ts}.webm`
    const storedId = blob && !simulated ? await upload(blob, caseCode, fileName, startedAt ?? Date.now()).catch(() => null) : null
    const recId = storedId ?? id
    if (blob) playbackUrls.set(recId, URL.createObjectURL(blob))
    updateDb((d) => {
      d.recordings.unshift({
        id: recId,
        caseCode,
        createdAt: Date.now(),
        durationSec,
        fileName,
        simulated: simulated || !storedId,
        share: 'private',
        history: [{ at: Date.now(), event: 'recorded' }],
      })
    })
    set({ status: 'idle', startedAt: null, caseCode: null })
    return caseCode
  }

  if (recorder && recorder.state !== 'inactive') {
    return new Promise((resolve) => {
      recorder!.onstop = () => finish().then(resolve)
      recorder!.stop()
    })
  }
  return finish()
}

export function shareWithPolice(recordingId: string) {
  updateDb((d) => {
    const r = d.recordings.find((x) => x.id === recordingId)
    if (!r) return
    r.share = 'pending'
    r.history.push({ at: Date.now(), event: 'shareRequested' })
  })
  setTimeout(
    () =>
      updateDb((d) => {
        const r = d.recordings.find((x) => x.id === recordingId)
        if (!r) return
        r.share = 'shared'
        r.history.push({ at: Date.now(), event: 'shared' })
      }),
    2500,
  )
}

const SERVER: RecState = { status: 'idle', startedAt: null, caseCode: null, simulated: false }
export function useRecorder() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => state,
    () => SERVER,
  )
}
