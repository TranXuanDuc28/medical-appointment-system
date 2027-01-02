/* Nhận thông báo đẩy Firebase khi web đang đóng. Tự xử lý sự kiện "push", không nạp thư viện:
 * iPhone yêu cầu mỗi tin đẩy phải hiện ngay một thông báo, nếu không sẽ im lặng rồi thu hồi đăng ký. */

// Bản mới dùng ngay, không đợi đóng hết cửa sổ
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = (event.data && event.data.json()) || {};
  } catch (e) {
    payload = {};
  }
  const message = payload.notification || payload.data || {};
  event.waitUntil(
    self.registration.showNotification(message.title || 'Life Care', {
      body: message.body || '',
      icon: '/icon-192.png',
      data: payload.data || {},
    })
  );
});

// Bấm vào thông báo thì mở trang Vé khám
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((tabs) => {
      const tab = tabs.find((t) => t.url.startsWith(self.location.origin));
      if (tab) return tab.focus().then(() => tab.navigate('/ve-kham')).catch(() => {});
      return self.clients.openWindow('/ve-kham');
    })
  );
});
