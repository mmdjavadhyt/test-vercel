const DEFAULT_AUTH_KEY = "CHANGE_ME_TO_A_STRONG_SECRETjgf6757445365gv765";

const HOP_BY_HOP_HEADERS = new Set([
  "host",
  "connection",
  "content-length",
  "transfer-encoding",
  "proxy-connection",
  "proxy-authorization",
  "keep-alive",
  "upgrade",
]);

function getAuthKey(override) {
  return override || process.env.AUTH_KEY || DEFAULT_AUTH_KEY;
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function normalizeHeaders(headers) {
  const result = {};
  for (const [key, value] of Object.entries(headers || {})) {
    if (HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      continue;
    }
    result[key] = value;
  }
  return result;
}

async function readJsonBody(request) {
  const text = await request.text();
  if (!text) {
    return null;
  }
  return JSON.parse(text);
}

function encodeBody(buffer) {
  return Buffer.from(buffer).toString("base64");
}

function collectResponseHeaders(response) {
  const headers = {};
  const setCookies = [];
  const seenCookies = new Set();

  function pushCookie(value) {
    if (!seenCookies.has(value)) {
      seenCookies.add(value);
      setCookies.push(value);
    }
  }

  if (typeof response.headers.getSetCookie === "function") {
    const cookies = response.headers.getSetCookie();
    if (cookies.length > 0) {
      for (const cookie of cookies) {
        pushCookie(cookie);
      }
    }
  }

  response.headers.forEach((value, key) => {
    if (key.toLowerCase() === "set-cookie") {
      pushCookie(value);
      return;
    }
    headers[key] = value;
  });

  if (setCookies.length > 0) {
    headers["set-cookie"] = setCookies;
  }

  return headers;
}

async function relaySingle(item) {
  if (!item.u || typeof item.u !== "string" || !/^https?:\/\//i.test(item.u)) {
    return { e: "bad url" };
  }

  const method = (item.m || "GET").toUpperCase();
  const headers = normalizeHeaders(item.h || {});
  const init = {
    method,
    headers,
    redirect: item.r === false ? "manual" : "follow",
  };

  if (item.b) {
    init.body = Buffer.from(item.b, "base64");
    if (item.ct && !Object.keys(headers).some((key) => key.toLowerCase() === "content-type")) {
      init.headers = { ...headers, "content-type": item.ct };
    }
  }

  const response = await fetch(item.u, init);
  const body = await response.arrayBuffer();

  return {
    s: response.status,
    h: collectResponseHeaders(response),
    b: encodeBody(body),
  };
}

async function relayBatch(items) {
  const results = await Promise.all(
    items.map((item) => relaySingle(item).catch((error) => ({ e: String(error) })))
  );
  return { q: results };
}

async function handleRelayRequest(request, options = {}) {
  const authKey = getAuthKey(options.authKey);
  const serviceName = options.serviceName || "vercel_app_scripts";

  if (request.method === "GET") {
    return jsonResponse({ ok: true, service: serviceName });
  }

  if (request.method === "HEAD") {
    return new Response(null, { status: 200 });
  }

  if (request.method !== "POST") {
    return jsonResponse({ e: "method not allowed" }, 405);
  }

  try {
    const payload = await readJsonBody(request);
    if (!payload || payload.k !== authKey) {
      return jsonResponse({ e: "unauthorized" });
    }

    if (Array.isArray(payload.q)) {
      return jsonResponse(await relayBatch(payload.q));
    }

    return jsonResponse(await relaySingle(payload));
  } catch (error) {
    return jsonResponse({ e: String(error) });
  }
}

export {
  DEFAULT_AUTH_KEY,
  handleRelayRequest,
  jsonResponse,
  relayBatch,
  relaySingle,
};