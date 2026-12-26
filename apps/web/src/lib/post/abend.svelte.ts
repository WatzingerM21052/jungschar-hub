/**
 * Rückmeldungen zu einem Elternabend für die Leitung (Entscheidung 0019). Im
 * echten Konto kommen die Namen vom Server und bleiben nur auf der Seite.
 */
import {
	abendFamilien,
	abendPerId,
	zusagePapier,
	zusagePapierZuruecksetzen,
	zusagenVon
} from '../demo/elternabendAktionen.svelte';
import { serverAbendStand, zusagenLaden } from '../echt/zusagen.svelte';
import {
	zusagenStand,
	type Elternabend,
	type ZusageAntwort,
	type ZusagenStand
} from '../elternbriefe/elternabend';
import { melden } from '../meldung.svelte';
import { geraet } from '../testraum/art';
import { fehlerText } from '../testraum/konto';
import { zusagenStandHolen, zusageVomPapier, type EingeladeneFamilie } from '../testraum/post';

export type Rueckmeldung = {
	id: string;
	name: string;
	antwort: ZusageAntwort | null;
	herkunft: 'app' | 'papier' | null;
};

/** Zahlen für die Liste der Elternabende. `null`: Die App kennt sie gerade nicht. */
export function abendStand(a: Elternabend): ZusagenStand | null {
	if (geraet.echt) {
		const stand = serverAbendStand(a.id);
		if (!stand) return null;
		const { ja, nein, gesamt } = stand;
		return { ja, nein, gesamt, offen: gesamt - ja - nein };
	}
	return zusagenStand(
		abendFamilien(a).map((k) => k.id),
		zusagenVon(a.id)
	);
}

export function rueckmeldungen(abendId: () => string) {
	let vomServer = $state.raw<{ abend: string; familien: EingeladeneFamilie[] } | null>(null);
	let fehler = $state(false);
	const liste = $derived.by((): Rueckmeldung[] => {
		if (geraet.echt) return vomServer?.abend === abendId() ? vomServer.familien : [];
		const a = abendPerId(abendId());
		const zusagen = zusagenVon(abendId());
		return a
			? abendFamilien(a).map((k) => ({
					id: k.id,
					name: k.name,
					antwort: zusagen[k.id]?.antwort ?? null,
					herkunft: zusagen[k.id]?.herkunft ?? null
				}))
			: [];
	});
	async function laden(): Promise<void> {
		if (!geraet.echt) return;
		const abend = abendId();
		const [e] = await Promise.all([zusagenStandHolen(abend), zusagenLaden()]);
		if (abend !== abendId()) return;
		fehler = !['ok', 'nicht-gefunden'].includes(e.art);
		if (e.art === 'ok') vomServer = { abend, familien: e.daten.familien };
		// Ohne gültige Einladung gibt es noch keine Rückmeldungen.
		else if (e.art === 'nicht-gefunden') vomServer = { abend, familien: [] };
	}
	async function amServer(familie: string, antwort: ZusageAntwort | null): Promise<boolean> {
		const e = await zusageVomPapier(abendId(), familie, antwort);
		if (e.art !== 'ok') melden(fehlerText(e));
		await laden();
		return e.art === 'ok';
	}
	return {
		get liste() {
			return liste;
		},
		/** „netz“ und „laedt“ heißen nicht, dass niemand eingeladen ist. */
		get stand(): 'da' | 'laedt' | 'netz' {
			if (!geraet.echt || vomServer?.abend === abendId()) return 'da';
			return fehler ? 'netz' : 'laedt';
		},
		laden,
		/** Antwort vom Papier eintragen, mit Rückgängig. */
		async papier(f: Rueckmeldung, antwort: ZusageAntwort | null): Promise<void> {
			let zurueck: () => void;
			if (geraet.echt) {
				if (!(await amServer(f.id, antwort))) return;
				zurueck = () => void amServer(f.id, f.antwort);
			} else {
				const id = abendId();
				const r = zusagePapier(id, f.id, antwort);
				if (!r) return;
				zurueck = () => void zusagePapierZuruecksetzen(id, f.id, r.vorher);
			}
			melden(
				antwort === null
					? `${f.name}: wieder offen.`
					: `${f.name}: ${antwort === 'ja' ? 'kommt' : 'kommt nicht'} (vom Papier).`,
				{ rueckgaengig: zurueck }
			);
		}
	};
}
