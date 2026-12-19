'use client';

import { toast } from 'sonner';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export interface ApiOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
  showErrorToast?: boolean; // Option to show toast on error
  _isRetry?: boolean; // Custom flag to prevent infinite loops on token refresh
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
    public data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Downloads a binary endpoint (e.g. a PDF) with the bearer token and hands it to the browser as a file. */
export async function apiDownload(endpoint: string, fallbackName: string): Promise<void> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('erp_auth_token') : null;
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (!res.ok) {
    const message = res.status === 403 ? 'Bạn không có quyền tải tệp này.' : 'Không thể tải tệp.';
    toast.error(message);
    throw new ApiError(message, res.status);
  }
  const disposition = res.headers.get('Content-Disposition') ?? '';
  const name = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** True for application/json and vendor types such as application/vnd.spring-boot.actuator.v3+json. */
export function isJsonContentType(contentType: string | null): boolean {
  if (!contentType) return false;
  const mime = contentType.split(';')[0].trim().toLowerCase();
  return mime === 'application/json' || mime.endsWith('+json');
}

export async function apiFetch<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const { params, headers, showErrorToast = true, ...restOptions } = options;

  // 1. Build Query Parameters if provided
  let url = `${API_BASE_URL}${endpoint}`;
  if (params) {
    const activeParams = Object.entries(params)
      .filter(([_, value]) => value !== undefined)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
      .join('&');
    if (activeParams) {
      url += `?${activeParams}`;
    }
  }

  // 2. Resolve authentication token from localStorage
  let token: string | null = null;
  if (typeof window !== 'undefined') {
    token = localStorage.getItem('erp_auth_token');
  }

  // 3. Build request headers
  const defaultHeaders: Record<string, string> = {};
  if (!(options.body instanceof FormData)) {
    defaultHeaders['Content-Type'] = 'application/json';
  }

  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  const mergedHeaders = {
    ...defaultHeaders,
    ...headers,
  };

  try {
    // 4. Perform the HTTP request
    const response = await fetch(url, {
      headers: mergedHeaders,
      // The refresh token is an HttpOnly cookie; send it (same-origin in production, CORS-credentialed in dev)
      credentials: 'include',
      ...restOptions,
    });

    // 5. Handle response status
    if (!response.ok) {
      let errorMessage = `Yêu cầu mạng thất bại với mã trạng thái ${response.status}`;
      let errorData = null;
      
      try {
        errorData = await response.json();
        if (errorData && (errorData.message || errorData.error)) {
          errorMessage = errorData.message || errorData.error;
        }
      } catch (_) {
        // Fallback if response is not JSON
        if (response.status === 404) {
          errorMessage = 'Không tìm thấy tài nguyên yêu cầu';
        } else if (response.status === 401) {
          errorMessage = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại';
        } else if (response.status === 403) {
          errorMessage = 'Bạn không có quyền truy cập tài nguyên này';
        } else if (response.status >= 500) {
          errorMessage = 'Lỗi máy chủ. Vui lòng thử lại sau';
        }
      }

      // The refresh token is an HttpOnly cookie JS cannot see; a stored access token means a session existed
      const hasRefreshToken = typeof window !== 'undefined' ? !!localStorage.getItem('erp_auth_token') : false;
      const willAttemptRefresh = response.status === 401 && endpoint !== '/api/v1/auth/refresh-token' && !options._isRetry && hasRefreshToken;

      if (showErrorToast && !willAttemptRefresh) {
        toast.error('Lỗi API', {
          description: errorMessage,
          duration: 5000,
        });
      }

      // Automatically attempt to refresh access token if it is expired (401)
      if (response.status === 401 && endpoint !== '/api/v1/auth/refresh-token' && !options._isRetry) {
        if (hasRefreshToken) {
          try {
            // The browser attaches the HttpOnly refresh cookie; the body stays empty
            const refreshResponse = await fetch(`${API_BASE_URL}/api/v1/auth/refresh-token`, {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: '{}',
            });

            if (refreshResponse.ok) {
              const refreshData = await refreshResponse.json();
              
              // Persist renewed tokens in localStorage
              localStorage.setItem('erp_auth_token', refreshData.accessToken);
              localStorage.setItem('erp_mock_role', refreshData.role);
              
              // Clone headers and retry the original apiFetch call with the new token
              const retriedHeaders = {
                ...headers,
                'Authorization': `Bearer ${refreshData.accessToken}`,
              };
              
              return await apiFetch<T>(endpoint, {
                ...options,
                headers: retriedHeaders,
                _isRetry: true,
              });
            }
          } catch (refreshErr) {
            console.error('Không thể tự động gia hạn token:', refreshErr);
          }
        }

        // If refresh fails or no refresh token is present, clear session and force redirect to login
        if (typeof window !== 'undefined') {
          localStorage.removeItem('erp_auth_token');
          localStorage.removeItem('erp_mock_role');
          localStorage.removeItem('erp_user_session');
          localStorage.removeItem('erp_require_pwd_change');

          // Clear the server-side httpOnly session cookie used by middleware
          try {
            await fetch('/api/session', { method: 'DELETE' });
          } catch (_) {
            // best-effort
          }

          if (!window.location.pathname.startsWith('/auth/')) {
            // Hard navigation on purpose: resets all client state after the session expired
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.href = '/auth/login?expired=true';
          }
        }
      }

      throw new ApiError(errorMessage, response.status, errorData);
    }

    // 6. Return response payload (handle empty or text responses)
    const contentType = response.headers.get('content-type');
    if (isJsonContentType(contentType)) {
      return response.json() as Promise<T>;
    }
    
    return (await response.text()) as unknown as T;
  } catch (error) {
    // Handle network errors (server not running, no internet, etc.)
    if (error instanceof ApiError) {
      throw error;
    }

    const networkErrorMessage = 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng hoặc đảm bảo backend đang chạy.';
    
    if (showErrorToast) {
      toast.error('Lỗi kết nối', {
        description: networkErrorMessage,
        duration: 5000,
        action: {
          label: 'Thử lại',
          onClick: () => window.location.reload(),
        },
      });
    }

    throw new ApiError(networkErrorMessage, undefined, error);
  }
}
