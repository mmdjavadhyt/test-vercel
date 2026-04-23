import http from "node:http";
import { handleRelayRequest } from "./relay-core.js";

const port = Number.parseInt(process.env.PORT || process.env.RELAY_PORT || "3000", 10);
const host = process.env.HOST || "0.0.0.0";
const serviceName = process.env.SERVICE_NAME || "vercel_app_scripts";

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];

    req.on("data", (chunk) => {
      chunks.push(chunk);
    });

    req.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    req.on("error", reject);
  });
}

function toHeadersObject(headers) {
  const result = {};
  for (const [key, value] of Object.entries(headers)) {
    if (Array.isArray(value)) {
      result[key] = value.join(", ");
    } else if (value != null) {
      result[key] = value;
    }
  }
  return result;
}

async function handleIncoming(req, res) {
  try {
    const origin = `http://${req.headers.host || `${host}:${port}`}`;
    const url = new URL(req.url || "/", origin);
    const body = req.method === "GET" || req.method === "HEAD" ? undefined : await readBody(req);

    const request = new Request(url, {
      method: req.method,
      headers: toHeadersObject(req.headers),
      body: body && body.length > 0 ? body : undefined,
    });

    const response = await handleRelayRequest(request, { serviceName });

    const headerEntries = {};
    for (const [key, value] of response.headers.entries()) {
      if (key.toLowerCase() === "set-cookie") {
        continue;
      }
      headerEntries[key] = value;
    }

    const setCookies = typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [];

    for (const [key, value] of Object.entries(headerEntries)) {
      res.setHeader(key, value);
    }
    if (setCookies.length > 0) {
      res.setHeader("set-cookie", setCookies);
    }
    res.statusCode = response.status;

    if (req.method === "HEAD") {
      res.end();
      return;
    }

    const arrayBuffer = await response.arrayBuffer();
    res.end(Buffer.from(arrayBuffer));
  } catch (error) {
    res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    res.end(String(error));
  }
}

http.createServer(handleIncoming).listen(port, host, () => {
  console.log(`Relay listening on http://${host}:${port}`);
});