import axios from 'axios';
import type { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import { APP_CONFIG, API_TIMEOUT } from '@constants/config';
import { SecureStorage } from '@services/storage';
import { Logger } from '@utils/logger';

// ---------------------------------------------------------------------------
// Token-refresh queue
// Prevents multiple simultaneous refresh requests when many 401s fire at once.
// ---------------------------------------------------------------------------
let isRefreshing = false;
let refreshQueue: Array<(token: string) => void> = [];

const onTokenRefreshed = (token: string) => {
  refreshQueue.forEach(cb => cb(token));
  refreshQueue = [];
};

// ---------------------------------------------------------------------------
// Axios instance
// ---------------------------------------------------------------------------
export const apiClient: AxiosInstance = axios.create({
  baseURL: APP_CONFIG.API_URL,
  timeout: API_TIMEOUT,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

// ---------------------------------------------------------------------------
// Request interceptor — attach access token
// ---------------------------------------------------------------------------
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig): Promise<InternalAxiosRequestConfig> => {
    const token = await SecureStorage.getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    Logger.debug(`→ ${config.method?.toUpperCase()} ${config.url}`, config.params, 'API');
    return config;
  },
  (error: unknown) => {
    Logger.error('Request interceptor error', error, 'API');
    return Promise.reject(error);
  },
);

// ---------------------------------------------------------------------------
// Response interceptor — handle 401 with token refresh
// ---------------------------------------------------------------------------
apiClient.interceptors.response.use(
  (response: AxiosResponse): AxiosResponse => {
    Logger.debug(`← ${response.status} ${response.config.url}`, null, 'API');
    return response;
  },
  async (error: unknown) => {
    const axiosError = error as {
      response?: { status: number };
      config?: InternalAxiosRequestConfig & { _retry?: boolean };
    };

    const status = axiosError?.response?.status;
    const originalRequest = axiosError?.config;

    // Attempt silent token refresh on 401
    if (status === 401 && originalRequest && !originalRequest._retry) {
      if (isRefreshing) {
        // Queue this request until the refresh is complete
        return new Promise<AxiosResponse>(resolve => {
          refreshQueue.push((token: string) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            resolve(apiClient(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = await SecureStorage.getRefreshToken();
        if (!refreshToken) throw new Error('No refresh token available');

        // Use a bare axios call to avoid triggering this interceptor again
        const { data } = await axios.post<{ accessToken: string }>(
          `${APP_CONFIG.API_URL}/auth/refresh`,
          { refreshToken },
        );

        await SecureStorage.setAccessToken(data.accessToken);
        onTokenRefreshed(data.accessToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        }
        return apiClient(originalRequest);
      } catch (refreshError) {
        Logger.error('Token refresh failed — user must re-login', refreshError, 'API');
        await SecureStorage.clearTokens();
        // Dispatch a logout event. The RootNavigator listens and redirects to Login.
        // EventEmitter pattern avoids circular imports with the store.
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    Logger.error(`API error ${status}`, axiosError?.response, 'API');
    return Promise.reject(error);
  },
);

export default apiClient;
