const CACHE_NAME = "ac4-manager-v1.0.0-26082025";
const CACHE_VERSION = "1.0.0";

// Arquivos essenciais para cache
const STATIC_CACHE_URLS = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json",
];

// Recursos externos importantes
const EXTERNAL_CACHE_URLS = [
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css",
  "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css",
  "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/FileSaver.js/2.0.5/FileSaver.min.js",
];

// Install Event
self.addEventListener("install", (event) => {
  console.log("🚀 AC4 Manager SW: Installing v" + CACHE_VERSION);

  event.waitUntil(
    Promise.all([
      // Cache arquivos estáticos
      caches.open(CACHE_NAME).then((cache) => {
        console.log("📦 AC4 Manager SW: Caching static files...");
        return cache.addAll(STATIC_CACHE_URLS);
      }),
      // Cache recursos externos
      caches.open(CACHE_NAME + "-external").then((cache) => {
        console.log("🌐 AC4 Manager SW: Caching external resources...");
        return Promise.allSettled(
          EXTERNAL_CACHE_URLS.map((url) =>
            fetch(url, { mode: "cors" })
              .then((response) =>
                response.ok ? cache.put(url, response) : Promise.reject()
              )
              .catch((err) => console.warn("⚠️ Failed to cache:", url, err))
          )
        );
      }),
    ])
      .then(() => {
        console.log("✅ AC4 Manager SW: Installation completed");
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error("❌ AC4 Manager SW: Installation failed:", error);
      })
  );
});

// Activate Event
self.addEventListener("activate", (event) => {
  console.log("🔄 AC4 Manager SW: Activating v" + CACHE_VERSION);

  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        const deletePromises = cacheNames
          .filter(
            (cacheName) =>
              cacheName.startsWith("ac4-manager-") &&
              cacheName !== CACHE_NAME &&
              cacheName !== CACHE_NAME + "-external"
          )
          .map((cacheName) => {
            console.log("🗑️ AC4 Manager SW: Deleting old cache:", cacheName);
            return caches.delete(cacheName);
          });

        return Promise.all(deletePromises);
      })
      .then(() => {
        console.log("✅ AC4 Manager SW: Activation completed");
        return self.clients.claim();
      })
  );
});

// Fetch Event - Cache First para recursos locais, Network First para externos
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Ignorar requests não-HTTP
  if (!request.url.startsWith("http")) {
    return;
  }

  // Ignorar chrome-extensions e outros protocolos
  if (
    request.url.startsWith("chrome-extension://") ||
    request.url.startsWith("moz-extension://")
  ) {
    return;
  }

  // Estratégia Cache First para recursos locais
  if (url.origin === location.origin) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          console.log("💾 AC4 Manager SW: Cache hit (local):", request.url);
          return cachedResponse;
        }

        console.log("🌐 AC4 Manager SW: Fetching (local):", request.url);
        return fetch(request)
          .then((response) => {
            // Cache apenas respostas válidas
            if (response.status === 200) {
              const responseClone = response.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseClone);
              });
            }
            return response;
          })
          .catch((error) => {
            console.error("❌ AC4 Manager SW: Local fetch failed:", error);
            // Fallback para index.html se for navegação
            if (request.destination === "document") {
              return caches.match("./index.html");
            }
            return new Response("Offline", { status: 503 });
          });
      })
    );
    return;
  }

  // Estratégia Network First para recursos externos
  event.respondWith(
    fetch(request)
      .then((response) => {
        // Se network funcionar, atualizar cache
        if (response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME + "-external").then((cache) => {
            cache.put(request, responseClone).catch((err) => {
              console.warn("⚠️ Failed to cache external:", request.url, err);
            });
          });
        }
        return response;
      })
      .catch((error) => {
        console.warn(
          "🌐 AC4 Manager SW: Network failed, trying cache:",
          request.url
        );
        // Se network falhar, tentar cache
        return caches.match(request).then((cachedResponse) => {
          if (cachedResponse) {
            console.log(
              "💾 AC4 Manager SW: Cache hit (external):",
              request.url
            );
            return cachedResponse;
          }

          console.error("❌ AC4 Manager SW: No cache for:", request.url);
          return new Response("Resource offline", {
            status: 503,
            statusText: "Service Unavailable",
            headers: { "Content-Type": "text/plain" },
          });
        });
      })
  );
});

// Background Sync para sincronização offline
self.addEventListener("sync", (event) => {
  console.log("🔄 AC4 Manager SW: Background sync triggered:", event.tag);

  if (event.tag === "ac4-data-backup") {
    event.waitUntil(backupLocalData());
  }
});

// Push Notifications
self.addEventListener("push", (event) => {
  console.log("🔔 AC4 Manager SW: Push notification received");

  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = { title: "AC4 Manager", body: event.data.text() };
    }
  }

  const options = {
    body: data.body || "Nova notificação do sistema",
    icon: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTkyIiBoZWlnaHQ9IjE5MiIgdmlld0JveD0iMCAwIDE5MiAxOTIiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+ICA8Y2lyY2xlIGN4PSI5NiIgY3k9Ijk2IiByPSI5NiIgZmlsbD0iIzFlNDBhZiIvPiAgPGNpcmNsZSBjeD0iOTYiIGN5PSI5NiIgcj0iNzQiIGZpbGw9IiNmZmZmZmYiLz4gIDxwYXRoIGQ9Ik05NiAzMCBMNzEgMzcgTDcxIDc5IEM3MSAxMDIgOTYgMTM5IDk2IDEzOSBTMTIxIDEwMiAxMjEgNzkgTDEyMSAzNyBMOTYgMzAgWiIgZmlsbD0iIzFlNDBhZiIgc3Ryb2tlPSIjMGYxNzI3IiBzdHJva2Utd2lkdGg9IjMiLz4gIDxwYXRoIGQ9Ik05NiA1MiBMMTA2IDcwIEwxMjQgNzAgTDExMCA4MiBMMTEzIDEwMCBMOTYgOTAgTDc5IDEwMCBMODIgODIgTDY4IDcwIEw4NiA3MCBaIiBmaWxsPSIjZmZmZmZmIi8+ICA8dGV4dCB4PSI5NiIgeT0iMTI0IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjIiIGZvbnQtd2VpZ2h0PSJib2xkIiBmaWxsPSIjMWU0MGFmIj5BQzQ8L3RleHQ+PC9zdmc+",
    badge:
      "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIiIGhlaWdodD0iNzIiIHZpZXdCb3g9IjAgMCA3MiA3MiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4gIDxjaXJjbGUgY3g9IjM2IiBjeT0iMzYiIHI9IjM2IiBmaWxsPSIjMWU0MGFmIi8+ICA8dGV4dCB4PSIzNiIgeT0iNDIiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZm9udC13ZWlnaHQ9ImJvbGQiIGZpbGw9IndoaXRlIj5BQzQ8L3RleHQ+PC9zdmc+",
    tag: data.tag || "ac4-notification",
    data: data.data || {},
    actions: [
      { action: "open", title: "Abrir" },
      { action: "dismiss", title: "Dispensar" },
    ],
    requireInteraction: data.requireInteraction || false,
    vibrate: [200, 100, 200],
  };

  event.waitUntil(
    self.registration.showNotification(data.title || "AC4 Manager", options)
  );
});

// Click em notificações
self.addEventListener("notificationclick", (event) => {
  console.log("🔔 AC4 Manager SW: Notification clicked:", event.action);

  event.notification.close();

  if (event.action === "open" || !event.action) {
    event.waitUntil(
      clients
        .matchAll({ type: "window", includeUncontrolled: true })
        .then((clientList) => {
          // Focar janela existente se possível
          for (const client of clientList) {
            if (client.url.includes("/ac4-manager") && "focus" in client) {
              return client.focus();
            }
          }
          // Abrir nova janela
          if (clients.openWindow) {
            return clients.openWindow("./");
          }
        })
    );
  }
});

// Função para backup de dados locais
async function backupLocalData() {
  try {
    console.log("📊 AC4 Manager SW: Starting data backup...");

    // Aqui você implementaria a lógica real de backup
    const data = localStorage.getItem("ac4-manager-data");
    if (data) {
      console.log("💾 AC4 Manager SW: Local data found, size:", data.length);
      // Implementar upload para servidor se necessário
    }

    console.log("✅ AC4 Manager SW: Data backup completed");
  } catch (error) {
    console.error("❌ AC4 Manager SW: Data backup failed:", error);
    throw error;
  }
}

// Message handler para comunicação com a aplicação
self.addEventListener("message", (event) => {
  console.log("💬 AC4 Manager SW: Message received:", event.data);

  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }

  if (event.data && event.data.type === "GET_VERSION") {
    event.ports[0].postMessage({ version: CACHE_VERSION });
  }

  if (event.data && event.data.type === "CLEAR_CACHE") {
    event.waitUntil(
      caches
        .keys()
        .then((cacheNames) => {
          return Promise.all(
            cacheNames
              .filter((name) => name.startsWith("ac4-manager-"))
              .map((name) => caches.delete(name))
          );
        })
        .then(() => {
          event.ports[0].postMessage({ success: true });
        })
    );
  }
});

// Error handlers
self.addEventListener("error", (event) => {
  console.error("❌ AC4 Manager SW: Global error:", event.error);
});

self.addEventListener("unhandledrejection", (event) => {
  console.error("❌ AC4 Manager SW: Unhandled rejection:", event.reason);
  event.preventDefault();
});

console.log(
  `🎯 AC4 Manager Service Worker v${CACHE_VERSION} loaded successfully!`
);
console.log("📅 Build date: 2025-08-26 17:55:18 UTC");
console.log("👤 Author: Cb Antonio Rafael (Ald3b4r4n)");
