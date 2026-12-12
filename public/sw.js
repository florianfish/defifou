// Service worker Défi Fou.
// L'app fonctionne en ligne : pas de cache applicatif, seulement une page « hors ligne »
// et la gestion des notifications push (parents).
const OFFLINE_CACHE = 'defifou-offline-v4'
const OFFLINE_URL = '/offline' // servi depuis public/offline.html (sans redirection)
const OFFLINE_ASSETS = ['/icon-192.png', '/illustrations/mascot-offline.svg']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(OFFLINE_CACHE).then((c) => c.addAll([OFFLINE_URL, ...OFFLINE_ASSETS])))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== OFFLINE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)))
    return
  }
  // Ressources de la page hors ligne (illustration, icône) : réseau d'abord, cache en secours.
  const url = new URL(event.request.url)
  if (url.origin === self.location.origin && OFFLINE_ASSETS.includes(url.pathname)) {
    event.respondWith(fetch(event.request).catch(() => caches.match(url.pathname)))
  }
})

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Défi Fou', {
      body: data.body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: data.tag,
      // Même tag (même défi) : la nouvelle notification remplace l'ancienne en sonnant à nouveau.
      renotify: Boolean(data.tag),
      data: { url: data.url || '/' },
    }),
  )
})

// Tap sur la notification : met au premier plan un onglet de l'app sur data.url, sinon en ouvre un.
// iOS n'affiche pas de boutons d'action : data.url mène directement à l'écran de validation.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (list) => {
      const client =
        list.find((c) => c.url === target) || list.find((c) => new URL(c.url).origin === self.location.origin)
      if (!client) return self.clients.openWindow(target)
      const focused = await client.focus().catch(() => client)
      if (focused.url === target || !('navigate' in focused)) return focused
      return focused.navigate(target).catch(() => self.clients.openWindow(target))
    }),
  )
})
