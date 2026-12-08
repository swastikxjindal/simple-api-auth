import { HttpError } from '../http.js';

// Each instance tracks one route. All clients share the same window boundaries.
export function fixedWindow(limit, { windowMs = 60_000, now = Date.now } = {}) {
  const counts = new Map();
  let activeWindow;

  return function check(request, response) {
    const time = now();
    const window = Math.floor(time / windowMs);
    if (window !== activeWindow) {
      counts.clear();
      activeWindow = window;
    }

    const ip = request.socket.remoteAddress;
    const used = counts.get(ip) ?? 0;
    const resetTime = (window + 1) * windowMs;
    response.setHeader('X-RateLimit-Limit', limit);
    response.setHeader('X-RateLimit-Remaining', Math.max(0, limit - used - 1));
    response.setHeader('X-RateLimit-Reset', Math.ceil(resetTime / 1000));

    if (used >= limit) {
      response.setHeader('Retry-After', Math.ceil((resetTime - time) / 1000));
      throw new HttpError(429, 'Too many requests. Try again after the window resets.');
    }
    counts.set(ip, used + 1);
  };
}
