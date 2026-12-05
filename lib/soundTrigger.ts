// DEMO: loud-sound detection via Web Audio + optional speech recognition for "help".
// Runs only while the page is open and only after the user presses "Start listening".

type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

const HELP_WORDS = ['help', 'እርዱኝ', 'እርዳታ', 'gargaaraa', 'gargaarsa']

export function speechSupported() {
  return typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
}

export async function startSoundTrigger(opts: { onLevel: (v: number) => void; onTrigger: () => void; threshold?: number; lang?: string }) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const ctx = new AudioContext()
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 512
  ctx.createMediaStreamSource(stream).connect(analyser)
  const data = new Uint8Array(analyser.fftSize)
  let raf = 0
  let fired = false
  const threshold = opts.threshold ?? 0.6

  const tick = () => {
    analyser.getByteTimeDomainData(data)
    let sum = 0
    for (const v of data) sum += ((v - 128) / 128) ** 2
    const level = Math.min(1, Math.sqrt(sum / data.length) * 3)
    opts.onLevel(level)
    if (level > threshold && !fired) {
      fired = true
      opts.onTrigger()
    }
    raf = requestAnimationFrame(tick)
  }
  tick()

  let recog: SpeechRecognitionLike | null = null
  if (speechSupported()) {
    const w = window as unknown as Record<string, new () => SpeechRecognitionLike>
    recog = new (w.SpeechRecognition || w.webkitSpeechRecognition)()
    recog.lang = opts.lang ?? 'en-US'
    recog.continuous = true
    recog.interimResults = true
    recog.onresult = (e) => {
      const text = Array.from(e.results).map((r) => r[0].transcript.toLowerCase()).join(' ')
      if (!fired && HELP_WORDS.some((w) => text.includes(w))) {
        fired = true
        opts.onTrigger()
      }
    }
    recog.onend = () => {
      if (recog) try { recog.start() } catch {}
    }
    try {
      recog.start()
    } catch {}
  }

  return () => {
    cancelAnimationFrame(raf)
    stream.getTracks().forEach((t) => t.stop())
    ctx.close()
    if (recog) {
      const r = recog
      recog = null
      r.onend = null
      r.stop()
    }
  }
}
