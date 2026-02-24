import { Request, Response, NextFunction } from 'express';

// Simple in-memory rate limiter (swap for Redis-based in production)
const requests = new Map<string, { count: number; resetAt: number }>();

// Prune expired entries periodically to prevent memory leak
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of requests) {
    if (now > record.resetAt) {
      requests.delete(key);
    }
  }
}, 5 * 60 * 1000).unref();

export function rateLimit(maxRequests = 100, windowMs = 60000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const record = requests.get(key);

    if (!record || now > record.resetAt) {
      requests.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (record.count >= maxRequests) {
      res.status(429).json({ error: { message: 'Too many requests', code: 'RATE_LIMITED' } });
      return;
    }

    record.count++;
    next();
  };
}
