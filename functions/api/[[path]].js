export async function onRequest({ request }) {
  const incoming = new URL(request.url);
  const upstream = new URL(incoming.pathname + incoming.search, "https://everything-hub-admin-api.yaqubisaeed29.workers.dev");
  const headers = new Headers(request.headers);
  headers.set("Origin", incoming.origin);
  headers.delete("Host");
  const init = { method: request.method, headers, redirect: "manual" };
  if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body;
  const response = await fetch(upstream.toString(), init);
  const out = new Headers(response.headers);
  out.delete("Access-Control-Allow-Origin");
  out.delete("Access-Control-Allow-Credentials");
  out.delete("Access-Control-Allow-Methods");
  out.delete("Access-Control-Allow-Headers");
  out.delete("Vary");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: out });
}
