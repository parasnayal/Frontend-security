import express from 'express';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const app = express();
const port = 3000;
const origin = 'http://127.0.0.1:3000';
const sessions = new Map();
const cookieOptions = { sameSite: 'strict', path: '/', maxAge: 60 * 60 * 1000 };
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
].join('; ');

app.disable('x-powered-by');
app.use((_request, response, next) => {
  response.set('Content-Security-Policy', csp);
  response.set('X-Content-Type-Options', 'nosniff');
  next();
});
app.use('/api', (request, response, next) => {
  response.set('Cache-Control', 'no-store');
  if (request.method !== 'GET' && request.get('Origin') !== origin) {
    return response.status(403).json({ error: 'Expected the lab origin.' });
  }
  next();
});
app.use(express.json({ limit: '4kb' }));

function sessionId(request) {
  const cookies = (request.get('Cookie') ?? '').split(';').map((part) => part.trim());
  return cookies.find((part) => part.startsWith('lab_session='))?.slice('lab_session='.length);
}

function getSession(request) {
  const id = sessionId(request);
  const session = sessions.get(id);
  if (session && session.expiresAt > Date.now()) return session;
  sessions.delete(id);
}

function profile(session) {
  return { name: 'Avery Morgan', role: 'Workshop participant', theme: session.theme };
}

app.post('/api/login', (request, response) => {
  for (const [id, session] of sessions) {
    if (session.expiresAt <= Date.now()) sessions.delete(id);
  }
  sessions.delete(sessionId(request));
  const id = randomUUID();
  const session = { theme: 'Light', expiresAt: Date.now() + cookieOptions.maxAge };
  sessions.set(id, session);

  // Protected: the actual mock login always uses an HttpOnly cookie.
  response.cookie('lab_session', id, { ...cookieOptions, httpOnly: true });
  // Teaching comparison: the readable marker illustrates weaker cookie settings.
  // The server uses neither marker for authentication.
  response.cookie('demo_visible', 'readable-marker', cookieOptions);
  response.cookie('demo_hidden', 'httponly-marker', { ...cookieOptions, httpOnly: true });
  response.json(profile(session));
});

app.use('/api', (request, response, next) => {
  const session = getSession(request);
  if (!session) return response.status(401).json({ error: 'Sign in to the mock account.' });
  response.locals.session = session;
  next();
});

app.get('/api/profile', (_request, response) => {
  response.json(profile(response.locals.session));
});

app.patch('/api/profile/theme', (request, response) => {
  const theme = request.body?.theme;
  if (theme !== 'Light' && theme !== 'Dark') {
    return response.status(400).json({ error: 'Choose Light or Dark.' });
  }
  // Authentication identifies the session. Same-origin requests share that session.
  const session = response.locals.session;
  session.theme = theme;
  response.json(profile(session));
});

app.post('/api/reset', (_request, response) => {
  const session = response.locals.session;
  session.theme = 'Light';
  response.json(profile(session));
});

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'Unknown API route.' });
});

app.get('/csp-check', (_request, response) => {
  response.set('Cache-Control', 'no-store');
  response.sendFile(fileURLToPath(new URL('./xss.html', import.meta.url)));
});
app.use(express.static(fileURLToPath(new URL('./dist', import.meta.url))));

app.use((error, _request, response, next) => {
  if (response.headersSent) return next(error);
  const status = error.status === 400 || error.status === 413 ? error.status : 500;
  response.status(status).json({ error: status === 500 ? 'Server error.' : 'Invalid request body.' });
});

app.listen(port, '127.0.0.1', () => {
  console.log('Frontend Security Lab running at ' + origin);
});
