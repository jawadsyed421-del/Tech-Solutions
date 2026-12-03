export async function database(query = {}, options = {}) {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
  if (!url || !key) throw new Error('Supabase is not configured');
  const endpoint = new URL('/rest/v1/project_inquiries', url);
  endpoint.search = new URLSearchParams(query).toString();
  const headers = { apikey: key, ...options.headers };
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
  const response = await fetch(endpoint, { ...options, headers, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`Supabase returned ${response.status}`);
  return response;
}

export function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
