import { describe, expect, it } from 'vitest';
import app, { type Env } from '../src/index';

const env = { ALLOWED_ORIGIN: 'http://localhost:5173' } as Env;

describe('GET /api/status', () => {
	it('meldet ok', async () => {
		const res = await app.request('/api/status', {}, env);
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ status: 'ok', version: '0.1.0' });
	});

	it('erlaubt nur die konfigurierte Herkunft', async () => {
		const res = await app.request(
			'/api/status',
			{ headers: { Origin: 'https://boese.example' } },
			env
		);
		expect(res.headers.get('access-control-allow-origin')).not.toBe('https://boese.example');
	});
});
