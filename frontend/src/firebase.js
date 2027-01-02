import { initializeApp } from "firebase/app";
import { getMessaging, getToken } from "firebase/messaging";

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

let messaging;
let activeConfig = null;

const isComplete = (c) => !!(c && c.apiKey && c.messagingSenderId && c.projectId && c.appId);

/** Khởi tạo một lần, bằng cấu hình máy chủ trả về (quản trị dán trên web) hoặc biến môi trường lúc build. */
const init = (serverConfig) => {
  const { vapidKey, ...config } = isComplete(serverConfig)
    ? serverConfig
    : { ...firebaseConfig, vapidKey: process.env.REACT_APP_FIREBASE_VAPID_KEY };
  if (!isComplete(config) || !vapidKey || !("serviceWorker" in navigator)) return null;
  if (!messaging) {
    messaging = getMessaging(initializeApp(config));
    activeConfig = { config, vapidKey };
  }
  return activeConfig;
};

/** Lần đầu đăng ký, service worker còn đang cài: xin mã ngay sẽ lỗi "no active Service Worker". */
const waitActive = (registration) =>
  new Promise((resolve, reject) => {
    if (registration.active) return resolve(registration);
    const worker = registration.installing || registration.waiting;
    if (!worker) return reject(new Error("Service worker không khởi động được"));
    const timer = setTimeout(() => reject(new Error("Service worker khởi động quá lâu")), 15000);
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") { clearTimeout(timer); resolve(registration); }
      if (worker.state === "redundant") { clearTimeout(timer); reject(new Error("Service worker cài đặt thất bại")); }
    });
    return undefined;
  });

/** Xin quyền thông báo, đăng ký service worker và trả mã thiết bị FCM (null nếu không được). */
export const requestForToken = async (serverConfig) => {
  try {
    if ((await Notification.requestPermission()) !== "granted") return null;
    const active = init(serverConfig);
    if (!active) return null;
    const query = new URLSearchParams(active.config).toString();
    const registration = await waitActive(await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${query}`));
    return (await getToken(messaging, { vapidKey: active.vapidKey, serviceWorkerRegistration: registration })) || null;
  } catch (err) {
    console.error("Không lấy được mã thiết bị FCM:", err);
    return null;
  }
};
