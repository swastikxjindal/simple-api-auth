import { createServer } from 'node:http';
import { HttpError, sendJson } from './http.js';
import { authRoutes } from './routes/auth.js';

export function createApp(store) {
  const route = authRoutes(store);
  return createServer(async (request, response) => {
    try {
      await route(request, response);
    } catch (error) {
      request.resume();
      if (error instanceof HttpError) {
        sendJson(response, error.status, { error: error.message });
      } else {
        console.error(error);
        sendJson(response, 500, { error: 'Internal server error.' });
      }
    }
  });
}
