import axios from 'axios';

const instance = axios.create({
    baseURL: process.env.REACT_APP_BACKEND_URL,
    withCredentials: true
});

let onUnauthorized = null;
let refreshPromise = null;

export const setOnUnauthorized = (handler) => {
    onUnauthorized = typeof handler === 'function' ? handler : null;
};

const notifyUnauthorized = () => {
    if (onUnauthorized) {
        try { onUnauthorized(); } catch (e) { /* bỏ qua */ }
    }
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
                if (!refreshPromise) {
                    refreshPromise = instance.post('/api/refresh-token').finally(() => {
                        refreshPromise = null;
                    });
                }
                const res = await refreshPromise;
                if (res && res.errCode === 0) {
                    return instance(originalRequest);
                }
                notifyUnauthorized();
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
