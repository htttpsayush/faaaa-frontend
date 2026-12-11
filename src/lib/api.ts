/**
 * PulseAI API Client
 * Centralized fetch client attaching JWT, handling base URL,
 * and managing unauthorized (401) session redirects.
 */

const rawUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
export const API_BASE_URL = rawUrl
  ? rawUrl.endsWith('/api/v1')
    ? rawUrl
    : `${rawUrl}/api/v1`
  : '/api/v1';

const TOKEN_KEY = 'pulseai_token';
const USER_KEY = 'pulseai_user';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  weight_kg?: number;
  height_cm?: number;
  calorie_target?: number;
  diet_preference?: string;
  [key: string]: unknown;
}

export interface AuthResponse {
  access_token: string;
  token_type?: string;
  user: AuthUser;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  weight_kg?: number;
  height_cm?: number;
  calorie_target?: number;
  diet_preference?: string;
}

class ApiClient {
  readonly baseUrl: string;
  private isRedirecting = false;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  getToken(): string | null {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    try {
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          return null;
        }
      }
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      return null;
    }
    return token;
  }

  setToken(token: string | null): void {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  getUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  setUser(user: AuthUser | null): void {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }

  logout(): void {
    this.setToken(null);
    this.setUser(null);
    window.location.href = '/login';
  }

  async request<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      const path = window.location.pathname;
      const isAuthPage = path === '/login' || path === '/signup';
      if (!isAuthPage && !this.isRedirecting) {
        this.isRedirecting = true;
        this.setToken(null);
        this.setUser(null);
        window.location.replace('/login');
      }
    }

    if (response.status === 204) {
      return null as T;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const message =
        (data as { detail?: string } | null)?.detail ||
        `Request failed with status ${response.status}`;
      throw new Error(message);
    }

    return data as T;
  }

  get<T = unknown>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  post<T = unknown>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });
  }

  put<T = unknown>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });
  }

  patch<T = unknown>(endpoint: string, data: unknown = {}): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  delete<T = unknown>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  async signup(userData: SignupPayload): Promise<AuthResponse> {
    const res = await this.post<AuthResponse>('/auth/signup', userData);
    this.setToken(res.access_token);
    this.setUser(res.user);
    return res;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await this.post<AuthResponse>('/auth/login', { email, password });
    this.setToken(res.access_token);
    this.setUser(res.user);
    return res;
  }
}

export const api = new ApiClient();
export default api;
