const MAX_BYTES = 2 * 1024 * 1024;

function cors(origin, allowedOrigin) {
  return {
    "Access-Control-Allow-Origin": origin === allowedOrigin ? allowedOrigin : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || "";
    const headers = cors(origin, allowedOrigin);

    if (request.method === "OPTIONS") {
      if (!allowedOrigin || origin !== allowedOrigin) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, headers);
    if (!allowedOrigin || origin !== allowedOrigin) return json({ error: "Origin not allowed" }, 403, headers);

    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400, headers); }

    let target;
    try { target = new URL(String(body.url || "")); } catch { return json({ error: "Invalid URL" }, 400, headers); }
    if (target.protocol !== "https:" || target.username || target.password) {
      return json({ error: "Only public HTTPS subscription URLs are allowed" }, 400, headers);
    }

    const allowedHosts = String(env.ALLOWED_HOSTS || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
    if (!allowedHosts.includes(target.hostname.toLowerCase())) {
      return json({ error: "This subscription host is not allowlisted" }, 403, headers);
    }

    let upstream;
    try {
      upstream = await fetch(target.toString(), {
        method: "GET",
        redirect: "manual",
        headers: { "Accept": "text/plain, application/json, */*" }
      });
    } catch {
      return json({ error: "Could not reach subscription provider" }, 502, headers);
    }

    if (upstream.status >= 300 && upstream.status < 400) {
      return json({ error: "Provider redirect is not supported; use its final HTTPS URL" }, 502, headers);
    }
    if (!upstream.ok) return json({ error: "Provider returned HTTP " + upstream.status }, 502, headers);

    const declaredLength = Number(upstream.headers.get("Content-Length") || 0);
    if (declaredLength > MAX_BYTES) return json({ error: "Subscription is larger than 2 MB" }, 413, headers);

    const content = await upstream.text();
    if (new TextEncoder().encode(content).byteLength > MAX_BYTES) {
      return json({ error: "Subscription is larger than 2 MB" }, 413, headers);
    }
    return json({ content }, 200, headers);
  }
};
