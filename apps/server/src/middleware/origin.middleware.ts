import type { RequestHandler } from 'express';

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/$/, '');
}

export function createMutationOriginGuard(allowedOrigins: ReadonlySet<string>): RequestHandler {
  return (req, res, next) => {
    if (!MUTATION_METHODS.has(req.method)) return next();

    const origin = req.get('origin');
    if (!origin || !allowedOrigins.has(normalizeOrigin(origin))) {
      return res.status(403).json({ message: 'This request origin is not allowed.' });
    }
    return next();
  };
}
