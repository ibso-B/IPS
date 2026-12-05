import { sendNotification, setVapidDetails } from 'web-push'

// Called only by the database (trigger in supabase/migrations/006_push.sql) with a shared secret.
// It signs and sends web push notifications to helpers near a new alert.

type Sub = { endpoint: string; p256dh: string; auth: string }

export async function POST(req: Request) {
  const secret = process.env.PUSH_SECRET
  if (!secret || req.headers.get('x-push-secret') !== secret) return new Response('forbidden', { status: 403 })

  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const priv = process.env.VAPID_PRIVATE_KEY
  if (!pub || !priv) return new Response('push not configured', { status: 500 })
  setVapidDetails('mailto:alerts@dimts.app', pub, priv)

  const { subscriptions, title, body, url } = (await req.json()) as { subscriptions: Sub[]; title: string; body: string; url: string }
  const payload = JSON.stringify({ title, body, url })
  const results = await Promise.allSettled(
    (subscriptions ?? []).map((s) =>
      sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 600, urgency: 'high' }),
    ),
  )
  const sent = results.filter((r) => r.status === 'fulfilled').length
  return Response.json({ sent, failed: results.length - sent })
}
