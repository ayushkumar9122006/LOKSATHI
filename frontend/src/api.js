export const OFFLINE = { code: 'offline', message: { en: 'No connection. Check your internet and try again.', hi: 'इंटरनेट नहीं है। जाँचकर फिर कोशिश करें।' } };

export async function api(path, { method = 'GET', body, form } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method, credentials: 'same-origin',
      headers: { 'X-Requested-With': 'loksathi', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: form || (body ? JSON.stringify(body) : undefined),
    });
  } catch { throw OFFLINE; }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw { status: res.status, ...(data?.error || { code: 'server_error', message: { en: 'Something went wrong. Please try again.', hi: 'कुछ गड़बड़ हुई। कृपया फिर कोशिश करें।' } }) };
  return data;
}
