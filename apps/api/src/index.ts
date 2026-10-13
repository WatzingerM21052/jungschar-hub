import { Hono } from 'hono';
import { cors } from 'hono/cors';

// Bewusst nur Hono-APIs verwenden: Das Backend soll auch außerhalb von
// Cloudflare laufen können (Entscheidung 0001, Plan B EU-Hoster).
export type Env = {
	ALLOWED_ORIGIN: string;
};

const app = new Hono<{ Bindings: Env }>();

app.use('/api/*', async (c, next) => {
	const middleware = cors({ origin: c.env.ALLOWED_ORIGIN, credentials: true });
	return middleware(c, next);
});

app.get('/api/status', (c) => c.json({ status: 'ok', version: '0.0.1' }));

export default app;
