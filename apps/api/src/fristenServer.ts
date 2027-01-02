import type { D1Database } from '@cloudflare/workers-types';
import {
	FRIST_HOECHSTENS,
	FRIST_STANDARD,
	type Fristen,
	type LoeschGrund
} from '../../web/src/lib/verwaltung/fristen';

/** Die Fristen für den Papierkorb, eingestellt vom Admin oder Standard. */
export async function fristenVon(db: D1Database, raum: string): Promise<Fristen> {
	const r = await db
		.prepare('SELECT grund, tage FROM fristen WHERE raum = ?1')
		.bind(raum)
		.all<{ grund: LoeschGrund; tage: number }>();
	const f: Fristen = { ...FRIST_STANDARD };
	for (const { grund, tage } of r.results) f[grund] = Math.min(tage, FRIST_HOECHSTENS[grund]);
	return f;
}
