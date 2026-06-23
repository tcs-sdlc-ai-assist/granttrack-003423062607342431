import { apiPost, apiGet } from './client';
import type { TokenResponse, User, UserRole } from '@/types/common';

export interface RegisterData {
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
}

export async function login(
  email: string,
  password: string,
): Promise<TokenResponse> {
  return apiPost<TokenResponse>('/api/v1/auth/login', { email, password });
}

export async function register(data: RegisterData): Promise<User> {
  return apiPost<User>('/api/v1/auth/register', data);
}

export async function getMe(): Promise<User> {
  return apiGet<User>('/api/v1/auth/me');
}
