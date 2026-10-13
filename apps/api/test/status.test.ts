import { describe, expect, it } from 'vitest';
import app from '../src/index';

const env = { ALLOWED_ORIGIN: 'http://localhost:5173' };

describe('GET /api/status', () => {
	it('meldet ok', async () => {
		const res = await app.request('/api/status', {}, env);
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ status: 'ok', version: '0.0.1' });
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
