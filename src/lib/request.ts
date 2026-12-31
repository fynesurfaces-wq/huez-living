import type { NextRequest } from 'next/server';
import type { z, ZodTypeAny } from 'zod';
import { ApiError } from './errors';

/** Defence in depth against NoSQL operator injection: no client JSON key may start with "$" or contain ".". */
function rejectOperators(v: unknown, depth = 0): void {
  if (depth > 12) throw new ApiError(400, 'Request is nested too deeply', 'TOO_DEEP');
  if (Array.isArray(v)) return v.forEach((x) => rejectOperators(x, depth + 1));
  if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      if (k.startsWith('$') || k.includes('.') || k === '__proto__' || k === 'constructor' || k === 'prototype') throw new ApiError(400, 'Invalid field name in request', 'INVALID_KEY');
      rejectOperators(x, depth + 1);
    }
  }
}

export async function body<S extends ZodTypeAny>(req: NextRequest, schema: S): Promise<z.infer<S>> {
  const MAX = 512 * 1024; // 512 KB is plenty for any admin form; blocks memory-exhaustion payloads
  if (Number(req.headers.get('content-length') || 0) > MAX) throw new ApiError(413, 'Request is too large', 'PAYLOAD_TOO_LARGE');
  const type = req.headers.get('content-type') || '';
  if (!type.includes('application/json')) throw new ApiError(415, 'Send the request as JSON', 'UNSUPPORTED_MEDIA_TYPE');
  const text = await req.text();
  if (text.length > MAX) throw new ApiError(413, 'Request is too large', 'PAYLOAD_TOO_LARGE');
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ApiError(400, 'Request body must be JSON', 'INVALID_JSON');
  }
  rejectOperators(json);
  return schema.parse(json);
}
