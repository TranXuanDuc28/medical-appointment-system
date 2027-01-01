// Bấm vào thông báo thì mở trang Vé khám (đặt trước khi nạp thư viện để không bị thư viện chặn)
self.addEventListener('notificationclick', (event) => {
  event.stopImmediatePropagation();
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((tabs) => {
      const tab = tabs.find((t) => t.url.startsWith(self.location.origin));
      if (tab) return tab.focus().then(() => tab.navigate('/my-queue')).catch(() => {});
      return clients.openWindow('/my-queue');
    })
  );
});

importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js');
importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js');

// Parse credentials passed as query parameters during service worker registration
const urlParams = new URLSearchParams(location.search);
const apiKey = urlParams.get('apiKey');
const authDomain = urlParams.get('authDomain');
const projectId = urlParams.get('projectId');
const storageBucket = urlParams.get('storageBucket');
const messagingSenderId = urlParams.get('messagingSenderId');
const appId = urlParams.get('appId');

if (apiKey && messagingSenderId && projectId) {
  firebase.initializeApp({
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
  });

  const messaging = firebase.messaging();

  // Thư viện tự hiện thông báo khi trang đang đóng; tự hiện thêm sẽ thành hai cái.
  firebase.messaging();
} else {
  console.warn('[firebase-messaging-sw.js] Missing Firebase credentials in query parameters. Background messaging not initialized.');
}
