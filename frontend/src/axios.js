import axios from 'axios';

const instance = axios.create({
    baseURL: process.env.REACT_APP_BACKEND_URL,
    withCredentials: true
});

let onUnauthorized = null;
let onTokenRefreshed = null;
let refreshPromise = null;

export const setOnUnauthorized = (handler) => {
    onUnauthorized = typeof handler === 'function' ? handler : null;
};

export const setOnTokenRefreshed = (handler) => {
    onTokenRefreshed = typeof handler === 'function' ? handler : null;
};

const notifyUnauthorized = () => {
    if (onUnauthorized) {
        try { onUnauthorized(); } catch (e) { /* bỏ qua */ }
    }
};

const notifyTokenRefreshed = () => {
    if (onTokenRefreshed) {
        try { onTokenRefreshed(); } catch (e) { /* bỏ qua */ }
    }
};

/**
 * Làm mới Access Token dùng chung 1 promise duy nhất (tránh đua rotate refresh token).
 * Khi thành công sẽ phát thông báo để Socket.IO tự kết nối lại với cookie `jwt` mới.
 */
export const refreshAccessToken = async () => {
    if (!refreshPromise) {
        refreshPromise = instance.post('/api/refresh-token').finally(() => {
            refreshPromise = null;
        });
    }
    const res = await refreshPromise;
    if (res && res.errCode === 0) {
        notifyTokenRefreshed();
        return true;
    }
    notifyUnauthorized();
    return false;
};

instance.interceptors.response.use(
    (response) => {
        return response.data;
    },
    async (error) => {
        const originalRequest = error.config || {};
        if (error.response && error.response.status === 401 && !originalRequest._retry) {
            if (originalRequest.url === '/api/refresh-token') {
                return Promise.reject(error);
            }
            originalRequest._retry = true;
            try {
                const ok = await refreshAccessToken();
                if (ok) {
                    return instance(originalRequest);
                }
            } catch (refreshError) {
                console.error("Refresh token expired or invalid:", refreshError);
                notifyUnauthorized();
                return Promise.reject(refreshError);
            }
        }
        return Promise.reject(error);
    }
);

export default instance;
