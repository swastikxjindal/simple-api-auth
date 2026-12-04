import { HttpError, readJson, sendJson } from '../http.js';
import { signup, login } from '../services/auth.js';

export function authRoutes(store) {
  return async function route(request, response) {
    const path = request.url.split('?')[0];
    if (path === '/api/auth/signup' && request.method === 'POST') {
      return sendJson(response, 201, await signup(store, await readJson(request)));
    }
    if (path === '/api/auth/login' && request.method === 'POST') {
      return sendJson(response, 200, await login(store, await readJson(request)));
    }
    throw new HttpError(404, 'Route not found.');
  };
}
