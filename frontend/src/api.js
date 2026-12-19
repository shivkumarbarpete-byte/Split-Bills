// Frontend API client, auth token helpers, paise <-> rupees formatting, and avatar utilities.
const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5001';

export function getToken() {
  return localStorage.getItem('token');
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuth(token, user) {
  localStorage.setItem('token', token);
  if (user) localStorage.setItem('user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export async function api(path, { method = 'GET', body } = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text || 'Unexpected server response' };
  }

  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/login') {
      clearAuth();
    }
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return data;
}

// Formats integer paise to INR string, e.g. 90000 -> "₹900.00", -3333 -> "-₹33.33"
export function rupees(paise, { signed = false } = {}) {
  const value = Number(paise) || 0;
  const abs = Math.abs(value) / 100;
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (value < 0) return `-₹${formatted}`;
  if (signed && value > 0) return `+₹${formatted}`;
  return `₹${formatted}`;
}

// Safely parses a rupee input string like "100.50" into integer paise (10050)
export function rupeesToPaise(input) {
  const trimmed = String(input ?? '').trim();
  if (!trimmed || !/^\d+(\.\d{1,2})?$/.test(trimmed)) return NaN;
  const [whole, frac = ''] = trimmed.split('.');
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'));
}

// Formats ISO date to a compact relative timestamp (e.g. "just now", "2h ago", "3d ago")
export function relativeDate(iso) {
  if (!iso) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// Deterministic avatar gradient derived from name (keeps hues grounded in blue/teal/amber/coral range)
const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #2B4CFF 0%, #5B7CFF 100%)', // cobalt
  'linear-gradient(135deg, #0D9488 0%, #2DD4BF 100%)', // teal
  'linear-gradient(135deg, #D97706 0%, #FBBF24 100%)', // amber
  'linear-gradient(135deg, #E11D48 0%, #FF5A4E 100%)', // coral
  'linear-gradient(135deg, #0284C7 0%, #38BDF8 100%)', // sky
  'linear-gradient(135deg, #16A34A 0%, #4ADE80 100%)', // emerald
  'linear-gradient(135deg, #4F46E5 0%, #818CF8 100%)', // indigo-blue
  'linear-gradient(135deg, #EA580C 0%, #FB923C 100%)', // warm orange
];

export function getInitials(name = '?') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function avatarGradient(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 100000;
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

// Simple keyword match for expense row category icons
export function expenseCategoryKey(description = '') {
  const d = description.toLowerCase();
  if (/dinner|lunch|breakfast|food|pizza|burger|chai|tea|coffee|snack|meal|cafe|restaurant|biryani|drink/.test(d)) {
    return 'food';
  }
  if (/cab|uber|ola|taxi|auto|fuel|petrol|diesel|bus|train|metro|toll|parking|ride/.test(d)) {
    return 'transport';
  }
  if (/hotel|stay|airbnb|flight|trip|hostel|villa|resort|ticket|booking/.test(d)) {
    return 'travel';
  }
  if (/grocery|groceries|mart|milk|veg|fruit|supermarket|blinkit|zepto|instamart|shop/.test(d)) {
    return 'shopping';
  }
  if (/rent|wifi|internet|electric|water|gas|bill|flat|utility|maid/.test(d)) {
    return 'home';
  }
  if (/movie|film|concert|game|party|club|show/.test(d)) {
    return 'entertainment';
  }
  return 'default';
}
