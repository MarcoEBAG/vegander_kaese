/* eslint-disable no-restricted-globals */

// Service Worker for Push Notifications and Offline Support
const CACHE_NAME = 'kaeserei-v1';
const OFFLINE_URL = '/offline.html';

// Install event
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll([
        '/',
        '/index.html',
        '/manifest.json'
      ]);
    })
  );
  self.skipWaiting();
});

// Activate event
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
          return null;
        })
      );
    })
  );
  self.clients.claim();
});

// Push event - handle incoming push notifications
self.addEventListener('push', (event) => {
  console.log('Push notification received:', event);
  
  let data = {
    title: 'Käserei Erinnerung',
    body: 'Sie haben eine neue Benachrichtigung',
    icon: '/logo192.png',
    badge: '/logo192.png',
    tag: 'kaeserei-reminder',
    requireInteraction: true
  };
  
  if (event.data) {
    try {
      const payload = event.data.json();
      data = { ...data, ...payload };
    } catch (e) {
      data.body = event.data.text();
    }
  }
  
  const options = {
    body: data.body,
    icon: data.icon || '/logo192.png',
    badge: data.badge || '/logo192.png',
    tag: data.tag || 'kaeserei-notification',
    requireInteraction: data.requireInteraction !== false,
    data: data.data || {},
    actions: data.actions || [
      { action: 'open', title: 'Öffnen' },
      { action: 'dismiss', title: 'Später' }
    ],
    vibrate: [200, 100, 200]
  };
  
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event);
  event.notification.close();
  
  const action = event.action;
  const data = event.notification.data || {};
  
  if (action === 'dismiss') {
    return;
  }
  
  // Open the app or focus existing window
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Check if there's already a window open
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            // Navigate to production if available
            if (data.productionId) {
              client.navigate(`/produktionen/${data.productionId}`);
            }
            return client.focus();
          }
        }
        // Open new window
        if (self.clients.openWindow) {
          const url = data.productionId 
            ? `/produktionen/${data.productionId}`
            : '/';
          return self.clients.openWindow(url);
        }
        return null;
      })
  );
});

// Background sync for offline support
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-sensor-data') {
    event.waitUntil(syncSensorData());
  }
});

async function syncSensorData() {
  // Sync any pending sensor data when back online
  const cache = await caches.open(CACHE_NAME);
  const pendingData = await cache.match('pending-sensor-data');
  
  if (pendingData) {
    const data = await pendingData.json();
    // Send to server
    try {
      await fetch('/api/sensors/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      await cache.delete('pending-sensor-data');
    } catch (e) {
      console.error('Failed to sync sensor data:', e);
    }
  }
}

// Periodic background sync for checking reminders
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'check-reminders') {
    event.waitUntil(checkReminders());
  }
});

async function checkReminders() {
  try {
    const response = await fetch('/api/reminders/pending');
    const reminders = await response.json();
    
    const now = new Date();
    for (const reminder of reminders) {
      const dueAt = new Date(reminder.due_at);
      if (dueAt <= now) {
        await self.registration.showNotification('Käserei Erinnerung', {
          body: reminder.title,
          icon: '/logo192.png',
          tag: `reminder-${reminder.id}`,
          requireInteraction: true,
          data: { reminderId: reminder.id, productionId: reminder.production_id }
        });
      }
    }
  } catch (e) {
    console.error('Failed to check reminders:', e);
  }
}

// Message handler for communication with main app
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const { title, options } = event.data;
    self.registration.showNotification(title, options);
  }
});
