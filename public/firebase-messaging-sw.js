// Service Worker Unificado para Estuda.ai
// Suporte a Firebase Cloud Messaging + Cache Completo Offline de Assets & App Shell
/* eslint-disable no-undef */

const CACHE_VERSION = 'estuda-ai-pwa-v1';
const STATIC_CACHE = `estuda-ai-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `estuda-ai-runtime-${CACHE_VERSION}`;

// Assets estáticos essenciais pré-cacheados durante o install
const CORE_PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png'
];

// 1. Instalação do Service Worker e pré-cache de assets essenciais
self.addEventListener('install', (event) => {
  console.log('[SW] Instalando Service Worker e pré-cacheando assets do Estuda.ai...');
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then(async (cache) => {
        try {
          await cache.addAll(CORE_PRECACHE_ASSETS);
        } catch (err) {
          console.warn('[SW] Aviso durante pré-cache de assets:', err);
          // Pré-cache individual para não abortar caso algum asset opcional falhe
          for (const asset of CORE_PRECACHE_ASSETS) {
            try {
              await cache.add(asset);
            } catch (singleErr) {
              console.warn(`[SW] Não foi possível pré-cachear ${asset}:`, singleErr);
            }
          }
        }
      })
      .then(() => self.skipWaiting())
  );
});

// 2. Ativação e limpeza de versões antigas de cache
self.addEventListener('activate', (event) => {
  console.log('[SW] Ativando novo Service Worker do Estuda.ai...');
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== STATIC_CACHE && cacheName !== RUNTIME_CACHE) {
              console.log('[SW] Removendo cache obsoleto:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// 3. Estratégias de cache para requisições de assets
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignorar métodos não-GET (POST, PUT, DELETE, etc.)
  if (request.method !== 'GET') {
    return;
  }

  // Ignorar protocolos não suportados (ex: chrome-extension, ws:)
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // Deixar que o SDK do Firebase gerencie suas próprias conexões e cache IndexedDB nativo
  // sem interferência de stream do Service Worker
  const isFirebaseBackend =
    url.hostname.includes('firestore.googleapis.com') ||
    url.hostname.includes('identitytoolkit.googleapis.com') ||
    url.hostname.includes('securetoken.googleapis.com') ||
    url.hostname.includes('firebaseinstallations.googleapis.com') ||
    url.hostname.includes('fcmregistrations.googleapis.com') ||
    url.pathname.includes('/google.firestore.v1.') ||
    url.pathname.includes('/channel');

  if (isFirebaseBackend) {
    return; // Passa direto para a rede/IndexedDB do Firestore
  }

  // Navegações de página (SPA App Shell): Network-First com fallback para cache do index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, responseClone));
          }
          return networkResponse;
        })
        .catch(async () => {
          console.log('[SW] Offline: servindo App Shell em cache para navegação:', request.url);
          const cachedNavigate = await caches.match(request);
          if (cachedNavigate) return cachedNavigate;
          const cachedIndex = await caches.match('/index.html');
          if (cachedIndex) return cachedIndex;
          const cachedRoot = await caches.match('/');
          return cachedRoot || new Response('Offline: recarregue quando a conexão for restabelecida.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        })
    );
    return;
  }

  // Assets estáticos (JS, CSS, fontes, imagens, ícones, Google Fonts)
  const isStaticAsset =
    url.origin === self.location.origin ||
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com') ||
    request.destination === 'script' ||
    request.destination === 'style' ||
    request.destination === 'image' ||
    request.destination === 'font';

  if (isStaticAsset) {
    // Stale-While-Revalidate com Cache-First
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        // Buscar versão atualizada na rede em segundo plano
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const responseClone = networkResponse.clone();
              caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, responseClone));
            }
            return networkResponse;
          })
          .catch(() => {
            // Se a rede falhar, nada a fazer — o cache local será retornado se existir
          });

        // Se já temos em cache, entrega imediatamente
        if (cachedResponse) {
          return cachedResponse;
        }

        // Se não estava em cache, aguarda a rede
        return fetchPromise.then((response) => response || caches.match('/index.html'));
      })
    );
  }
});

// 4. Mensagens entre cliente e Service Worker
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// =========================================================================
// 5. Suporte a Firebase Cloud Messaging (FCM) em segundo plano
// =========================================================================
importScripts('https://www.gstatic.com/firebasejs/10.14.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.0/firebase-messaging-compat.js');

const firebaseConfig = {
  projectId: "gen-lang-client-0835545514",
  appId: "1:592972461434:web:d1eadb669a6b6a200412c3",
  apiKey: "AIzaSyDMdC0Gw4runMX6k9yhYJF8Tokb0_CEsSw",
  authDomain: "gen-lang-client-0835545514.firebaseapp.com",
  messagingSenderId: "592972461434"
};

try {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    console.log('[SW FCM] Mensagem push recebida em segundo plano:', payload);

    const title = payload.notification?.title || payload.data?.title || 'Estuda.ai - Alerta de Estudos';
    const body = payload.notification?.body || payload.data?.body || 'Você tem novas pendências acadêmicas.';
    const tipo = payload.data?.tipo || 'estudo';

    const options = {
      body,
      icon: '/icon.svg',
      badge: '/favicon.ico',
      tag: `estuda-ai-${tipo}-${Date.now()}`,
      data: {
        ...payload.data,
        url: payload.data?.url || '/',
        clickAction: payload.data?.clickAction || '/'
      },
      actions: tipo === 'revisao' ? [
        { action: 'revisar', title: '🧠 Revisar Agora' },
        { action: 'fechar', title: 'Mais tarde' }
      ] : tipo === 'prova' ? [
        { action: 'ver_prova', title: '📅 Ver Prova' },
        { action: 'fechar', title: 'Entendido' }
      ] : [
        { action: 'abrir', title: 'Abrir Painel' }
      ],
      vibrate: [200, 100, 200]
    };

    return self.registration.showNotification(title, options);
  });
} catch (e) {
  console.warn('[SW FCM] Inicialização do compat FCM:', e);
}

// Manipulador de clique na notificação push
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const action = event.action;
  const data = event.notification.data || {};

  let targetPath = '/';
  if (action === 'revisar' || data.tipo === 'revisao') {
    targetPath = '/?action=review';
  } else if (action === 'ver_prova' || data.tipo === 'prova') {
    targetPath = '/?action=calendar';
  } else if (data.url) {
    targetPath = data.url;
  }

  if (action === 'fechar') {
    return;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.postMessage({
            type: 'FCM_NOTIFICATION_CLICK',
            data
          });
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetPath);
      }
    })
  );
});
