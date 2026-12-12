import type { ErpUser, RolePermissionEntry } from '../types/erp';
import { ROLE_MATRIX_ALL_KEYS } from '../types/erp';
import { getDefaultPermissionForRoleModule } from './erpLogic';

export const LOCAL_STATIC_TOKEN = 'local-static-session';

const API_UNAVAILABLE_SESSION_KEY = 'mhkn_ga_api_unavailable_v1';

const STATIC_HOST_SUFFIXES = [
  '.vercel.app',
  '.netlify.app',
  '.pages.dev',
  '.github.io',
  '.surge.sh',
  '.web.app',
  '.firebaseapp.com',
];

let apiUnavailableInMemory = false;

export function getApiBaseUrl(): string {
  const configured =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
      ? String(import.meta.env.VITE_API_BASE_URL).trim()
      : '';
  return configured.replace(/\/+$/, '');
}

export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const base = getApiBaseUrl();
  if (!base) return path;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export function isKnownStaticHost(): boolean {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_STATIC_MODE === 'true') {
    return true;
  }
  if (getApiBaseUrl()) {
    return false;
  }
  if (typeof window === 'undefined') {
    return false;
  }
  const host = window.location.hostname.toLowerCase();
  if (!host) return false;
  return STATIC_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

export function isStaticDeployment(): boolean {
  if (apiUnavailableInMemory || isKnownStaticHost()) {
    return true;
  }
  if (typeof window !== 'undefined') {
    try {
      if (window.sessionStorage.getItem(API_UNAVAILABLE_SESSION_KEY) === '1') {
        apiUnavailableInMemory = true;
        return true;
      }
    } catch {
      // Ignore storage restrictions
    }
  }
  return false;
}

export function markApiUnavailable(): void {
  apiUnavailableInMemory = true;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(API_UNAVAILABLE_SESSION_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  }
}

export function isJsonResponse(res: Response): boolean {
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  return ct.includes('application/json') || ct.includes('+json');
}

const EXTRA_MODULE_KEYS = [
  'dashboard',
  'division-ops',
  'perizinan',
  'inspections',
  'master-data',
  'settings',
];

export function createDefaultDirectSession(): {
  token: string;
  user: ErpUser;
  permissions: RolePermissionEntry[];
} {
  const allKeys = Array.from(new Set([...ROLE_MATRIX_ALL_KEYS, ...EXTRA_MODULE_KEYS]));
  const permissions: RolePermissionEntry[] = allKeys.map((key) =>
    getDefaultPermissionForRoleModule('SUPER_ADMIN', key),
  );

  const user: ErpUser = {
    id: 'usr-direct-superadmin',
    name: 'Super Admin GA',
    email: 'ga.operations@mayapadahospital.com',
    employeeId: 'GA-001',
    roleId: 'role-super-admin',
    roleCode: 'SUPER_ADMIN',
    roleName: 'Super Admin',
    departmentId: 'dept-ga',
    departmentName: 'General Affairs',
    divisionScope: 'Semua Bagian',
    subDivisionScope: 'Seluruh Sub-Bagian',
    status: 'Aktif',
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  return {
    token: LOCAL_STATIC_TOKEN,
    user,
    permissions,
  };
}
