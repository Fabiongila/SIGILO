import { apiRequest } from './apiClient';

export type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] };
export type ApiVoter = {
  id: string;
  registration_number: string;
  full_name: string;
  date_of_birth: string | null;
  sex: string;
  province: string;
  municipality: string;
  is_active: boolean;
  biometric_session_id: string | null;
  created_at: string;
};
export type ApiElection = {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  status: 'draft' | 'published' | 'active' | 'closed' | 'cancelled';
  rules: Record<string, unknown>;
  created_at: string;
};
export type ApiCandidate = {
  id: string;
  election: string;
  name: string;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
};
export type ApiDevice = {
  id: string;
  name: string;
  is_active: boolean;
  status: 'online' | 'offline' | 'revoked';
  last_seen_at: string | null;
  created_at: string;
  token?: string;
};
export type ApiBiometricSession = {
  id: string;
  voter: string;
  voter_name: string;
  registration_number: string;
  device_id: string;
  status: 'pending' | 'queued' | 'in_progress' | 'completed' | 'failed';
  failure_code: string;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  expires_at: string | null;
};
export type ApiAccount = { id: number; username: string; email: string; is_staff: boolean; roles: string[] };

function page<T>(value: T[] | Paginated<T>): Paginated<T> {
  return Array.isArray(value) ? { count: value.length, next: null, previous: null, results: value } : value;
}

function query(path: string, params: Record<string, string>) {
  const search = new URLSearchParams(params);
  return `${path}?${search.toString()}`;
}

export async function login(username: string, password: string) {
  return apiRequest<{ token: string; user: ApiAccount }>('/auth/login/', { method: 'POST', body: JSON.stringify({ username, password }) }, null);
}
export const getCurrentAccount = () => apiRequest<ApiAccount>('/auth/me/');
export const logout = () => apiRequest<void>('/auth/logout/', { method: 'POST', body: '{}' });

export async function listVoters(search = '') {
  return page(await apiRequest<ApiVoter[] | Paginated<ApiVoter>>(query('/voters/', search ? { search } : {})));
}
export const createVoter = (data: Omit<ApiVoter, 'id' | 'is_active' | 'biometric_session_id' | 'created_at'>) =>
  apiRequest<ApiVoter>('/voters/', { method: 'POST', body: JSON.stringify(data) });
export async function importVoters(file: File) {
  const data = new FormData();
  data.append('file', file);
  return apiRequest<{ created: number }>('/voters/import-csv/', { method: 'POST', body: data });
}

export async function listElections(search = '') {
  return page(await apiRequest<ApiElection[] | Paginated<ApiElection>>(query('/elections/', search ? { search } : {})));
}
export const createElection = (data: Pick<ApiElection, 'title' | 'description' | 'starts_at' | 'ends_at' | 'rules'>) =>
  apiRequest<ApiElection>('/elections/', { method: 'POST', body: JSON.stringify(data) });
export const updateElection = (id: string, data: Partial<ApiElection>) =>
  apiRequest<ApiElection>(`/elections/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });
export async function listCandidates(election?: string) {
  return page(await apiRequest<ApiCandidate[] | Paginated<ApiCandidate>>(query('/candidates/', election ? { election } : {})));
}
export const createCandidate = (data: Pick<ApiCandidate, 'election' | 'name' | 'description' | 'display_order'>) =>
  apiRequest<ApiCandidate>('/candidates/', { method: 'POST', body: JSON.stringify(data) });
export const updateCandidate = (id: string, data: Partial<ApiCandidate>) =>
  apiRequest<ApiCandidate>(`/candidates/${id}/`, { method: 'PATCH', body: JSON.stringify(data) });

export async function listDevices() {
  return page(await apiRequest<ApiDevice[] | Paginated<ApiDevice>>('/devices/'));
}
export const createDevice = (data: Pick<ApiDevice, 'id' | 'name'>) =>
  apiRequest<ApiDevice>('/devices/', { method: 'POST', body: JSON.stringify(data) });
export const rotateDeviceToken = (id: string) =>
  apiRequest<{ id: string; token: string }>(`/devices/${encodeURIComponent(id)}/rotate-token/`, { method: 'POST', body: '{}' });
export const revokeDevice = (id: string) =>
  apiRequest<void>(`/devices/${encodeURIComponent(id)}/`, { method: 'DELETE' });

export async function listBiometricSessions() {
  return page(await apiRequest<ApiBiometricSession[] | Paginated<ApiBiometricSession>>('/biometric-sessions/'));
}
export const getBiometricSession = (id: string) => apiRequest<ApiBiometricSession>(`/biometric-sessions/${id}/`);
export const startBiometricSession = (id: string, device_id: string) =>
  apiRequest<ApiBiometricSession>(`/biometric-sessions/${id}/start/`, { method: 'POST', body: JSON.stringify({ device_id }) });
export const retryBiometricSession = (id: string) =>
  apiRequest<ApiBiometricSession>(`/biometric-sessions/${id}/retry/`, { method: 'POST', body: '{}' });
