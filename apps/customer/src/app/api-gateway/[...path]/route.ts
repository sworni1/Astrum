import { NextResponse } from "next/server";

const GATEWAY_URL = (
  process.env.API_GATEWAY_INTERNAL_URL ?? "http://127.0.0.1:3580"
).replace(/\/+$/, "");

const FORWARDED_REQUEST_HEADERS = [
  "accept",
  "accept-language",
  "content-type",
  "cookie",
  "user-agent",
  "idempotency-key",
];

const DROPPED_RESPONSE_HEADERS = new Set([
  "content-encoding",
  "content-length",
  "transfer-encoding",
]);

export const dynamic = "force-dynamic";

type ProxyContext = { params: Promise<{ path: string[] }> };

const INVALID_PATH_SEGMENTS = new Set([".", ".."]);

function isValidPath(path: string[]): boolean {
  return path.every(
    (segment) =>
      segment.length > 0 &&
      !INVALID_PATH_SEGMENTS.has(segment) &&
      !segment.includes("/") &&
      !segment.includes("\\"),
  );
}

async function proxy(request: Request, context: ProxyContext): Promise<Response> {
  const { path } = await context.params;

  if (!isValidPath(path)) {
    return NextResponse.json(
      { code: "INVALID_PATH", message: "Invalid path" },
      { status: 400 },
    );
  }

  const incoming = new URL(request.url);
  const encodedPath = path.map((segment) => encodeURIComponent(segment)).join("/");
  const target = new URL(`/api/${encodedPath}${incoming.search}`, GATEWAY_URL);

  if (!target.pathname.startsWith("/api/")) {
    return NextResponse.json(
      { code: "INVALID_PATH", message: "Invalid path" },
      { status: 400 },
    );
  }

  const headers = new Headers();

  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);

    if (value) {
      headers.set(name, value);
    }
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  let upstream: Response;

  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: "manual",
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { code: "GATEWAY_UNREACHABLE", message: "API gateway is unreachable" },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers();

  upstream.headers.forEach((value, key) => {
    if (!DROPPED_RESPONSE_HEADERS.has(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });

  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append("set-cookie", cookie);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export {
  proxy as DELETE,
  proxy as GET,
  proxy as HEAD,
  proxy as OPTIONS,
  proxy as PATCH,
  proxy as POST,
  proxy as PUT,
};
