'use client'

import { useSyncExternalStore } from 'react'
import { uid, updateDb } from './mock-db'

// Consent-only audio recording. Upload is simulated; the backend will store the blob
// in a private Supabase Storage bucket and compute the SHA-256 hash + timestamp.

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

  const finish = () => {
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    if (chunks.length) playbackUrls.set(id, URL.createObjectURL(new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' })))
    recorder = null
    return new Promise<string>((resolve) =>
      setTimeout(() => {
        const ts = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)
        updateDb((d) => {
          d.recordings.unshift({
            id,
            caseCode,
            createdAt: Date.now(),
            durationSec,
            fileName: `${caseCode}_${ts}.webm`,
            simulated,
            share: 'private',
            history: [{ at: Date.now(), event: 'recorded' }],
          })
        })
        set({ status: 'idle', startedAt: null, caseCode: null })
        resolve(caseCode)
      }, 1500),
    )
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
