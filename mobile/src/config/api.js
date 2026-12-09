import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.137.44:3000';

export async function getToken() {
  return AsyncStorage.getItem('learnloop_token');
}

export async function setToken(token) {
  if (token) await AsyncStorage.setItem('learnloop_token', token);
  else await AsyncStorage.removeItem('learnloop_token');
}

export async function apiRequest(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const token = await getToken();
  if (token) headers.Authorization = 'Bearer ' + token;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    let data = null;
    try {
      data = await res.json();
    } catch (_) {}

    if (!res.ok) {
      const serverMsg = (data && (data.error || data.message)) || 'Алдааны дэлгэрэнгүй ирсэнгүй';
      throw new Error(`[${res.status}] ${serverMsg}`);
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`Сервертэй холбогдох хугацаа хэтэрлээ (${API_BASE_URL}${path})`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}