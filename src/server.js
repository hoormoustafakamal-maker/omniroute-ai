import http from "node:http";
import { loadProviders, resolveProvider } from "./providers.js";

const providers = loadProviders();
const timeoutMs = Number(process.env.OMNIROUTE_TIMEOUT_MS || 30000);

function sendJson(response, status, body) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  let data = "";
  for await (const chunk of request) {
    data += chunk;
  }

  if (!data) {
    return {};
  }

  return JSON.parse(data);
}

async function proxyChat(request, response) {
  const body = await readJson(request);
  const model = body.model;
  const provider = resolveProvider(
    providers,
    model,
    request.headers["x-omniroute-provider"]
  );

  if (!provider) {
    sendJson(response, 400, {
      error: {
        message: "No configured provider supports this model",
        type: "routing_error"
      }
    });
    return;
  }

  const upstream = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "authorization": `Bearer ${provider.apiKey}`,
      "content-type": "application/json"
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs)
  });

  response.writeHead(upstream.status, {
    "content-type": upstream.headers.get("content-type") || "application/json"
  });

  if (body.stream) {
    response.flushHeaders();
    for await (const chunk of upstream.body) {
      response.write(chunk);
    }
    response.end();
  } else {
    response.end(await upstream.text());
  }
}

export function createServer() {
  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");

      if (request.method === "GET" && url.pathname === "/health") {
        sendJson(response, 200, { status: "ok", providers: providers.map(({ name }) => name) });
        return;
      }

      if (request.method === "GET" && url.pathname === "/v1/models") {
        const data = providers.flatMap((provider) =>
          provider.models.map((model) => ({
            id: model,
            object: "model",
            owned_by: provider.name
          }))
        );
        sendJson(response, 200, { object: "list", data });
        return;
      }

      if (request.method === "POST" && url.pathname === "/v1/chat/completions") {
        await proxyChat(request, response);
        return;
      }

      sendJson(response, 404, { error: { message: "Not found", type: "invalid_request" } });
    } catch (error) {
      if (error?.name === "TimeoutError") {
        sendJson(response, 504, { error: { message: "Provider timed out", type: "timeout" } });
      } else if (error instanceof SyntaxError) {
        sendJson(response, 400, { error: { message: "Invalid JSON", type: "invalid_request" } });
      } else {
        sendJson(response, 502, { error: { message: "Provider request failed", type: "upstream_error" } });
      }
    }
  });
}

const port = Number(process.env.PORT || 3000);
if (process.env.NODE_ENV !== "test") {
  createServer().listen(port, () => {
    console.log(`OmniRoute listening on http://localhost:${port}`);
  });
}
