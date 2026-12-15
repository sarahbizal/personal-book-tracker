import type { Request } from "express";
import { ipKeyGenerator } from "express-rate-limit";

//The key the rate limiters count by. Digital Ocean puts the browser's address in its own header, so req.ip would be their proxy.
//Only set CLIENT_IP_HEADER when the host fills that header in itself, or anyone could make up an address and skip the limits
export function rateLimitKey(req: Request): string {
  const header = process.env.CLIENT_IP_HEADER;
  const ip = (header && req.get(header)) || req.ip || "unknown";
  return ipKeyGenerator(ip);
}
