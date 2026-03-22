// Service Worker and Push Notification utilities

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Register Service Worker
export const registerServiceWorker = async () => {
  if (!('serviceWorker' in navigator)) {
    console.log('Service Workers not supported');
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register('/service-worker.js', {
      scope: '/'
    });
    
    console.log('Service Worker registered:', registration.scope);
    
    // Check for updates
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;
      if (newWorker) {
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // New version available
            console.log('New version available');
          }
        });
      }
    });
    
    return registration;
  } catch (error) {
    console.error('Service Worker registration failed:', error);
    return null;
  }
};

// Request Push Notification Permission
export const requestPushPermission = async () => {
  if (!('Notification' in window)) {
    console.log('Notifications not supported');
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  return false;
};

// Subscribe to Push Notifications
export const subscribeToPush = async (registration) => {
  if (!registration) {
    console.log('No service worker registration');
    return null;
  }

  try {
    // Get VAPID public key from server
    const response = await fetch(`${API}/push/vapid-key`);
    const { publicKey } = await response.json();
    
    if (!publicKey) {
      console.log('No VAPID key configured');
      return null;
    }

    // Subscribe
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey)
    });

    // Send subscription to server
    await fetch(`${API}/push/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(subscription.toJSON())
    });

    console.log('Push subscription successful');
    return subscription;
  } catch (error) {
    console.error('Push subscription failed:', error);
    return null;
  }
};

// Unsubscribe from Push Notifications
export const unsubscribeFromPush = async (registration) => {
  if (!registration) return;

  try {
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      await subscription.unsubscribe();
      await fetch(`${API}/push/unsubscribe?endpoint=${encodeURIComponent(subscription.endpoint)}`, {
        method: 'DELETE'
      });
    }
  } catch (error) {
    console.error('Push unsubscription failed:', error);
  }
};

// Check if Push is supported and subscribed
export const isPushSubscribed = async (registration) => {
  if (!registration) return false;
  
  try {
    const subscription = await registration.pushManager.getSubscription();
    return !!subscription;
  } catch (error) {
    return false;
  }
};

// Send a local notification (using Service Worker)
export const sendLocalNotification = async (title, options = {}) => {
  const registration = await navigator.serviceWorker.ready;
  
  if (Notification.permission === 'granted') {
    await registration.showNotification(title, {
      icon: '/logo192.png',
      badge: '/logo192.png',
      tag: 'kaeserei-local',
      requireInteraction: true,
      ...options
    });
  }
};

// Helper function to convert VAPID key
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

// Check reminders periodically and show notifications
export const startReminderChecker = (intervalMs = 60000) => {
  const checkReminders = async () => {
    try {
      const response = await fetch(`${API}/reminders/pending`);
      const reminders = await response.json();
      
      const now = new Date();
      for (const reminder of reminders) {
        const dueAt = new Date(reminder.due_at);
        if (dueAt <= now) {
          // Check if we already notified (using localStorage)
          const notifiedKey = `notified_${reminder.id}`;
          if (!localStorage.getItem(notifiedKey)) {
            await sendLocalNotification(`Käserei: ${reminder.title}`, {
              body: reminder.description || 'Zeit für den nächsten Schritt!',
              tag: `reminder-${reminder.id}`,
              data: { 
                reminderId: reminder.id, 
                productionId: reminder.production_id 
              }
            });
            localStorage.setItem(notifiedKey, 'true');
          }
        }
      }
    } catch (error) {
      console.error('Error checking reminders:', error);
    }
  };

  // Initial check
  checkReminders();
  
  // Set up interval
  return setInterval(checkReminders, intervalMs);
};
