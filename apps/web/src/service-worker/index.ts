/**
 * Service Worker des Jungschar-Hubs (Rework P9e2, Spez. §1): speichert das
 * ganze App-Paket, damit die App ohne Netz startet. Er fasst nur eigene,
 * statische Dateien per GET an, nie fremde Adressen oder Server-Antworten
 * (E-P9e2-6). Die Regeln stehen in `lib/pwa/strategie.ts`.
 */
import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self } from '$app/service-worker';
import {
	basisAus,
	istAppSeite,
	istThemeWelt,
	mitBasis,
	seitenPfad,
	strategie
} from '../lib/pwa/strategie';

/** Wie in `lib/testraum/verbindung.ts`, das im Service Worker nicht läuft. */
const API = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const SPEICHER = `hub-${version}`;
const basis = basisAus(self.location.pathname);
/**
 * App-Hülle für Pfade ohne vorab gebaute Seite: die Startseite. Sie lädt die App,
 * die dann im Browser zum richtigen Pfad leitet (wie `404.html` auf dem Server;
 * die Vorschau liefert `404.html` selbst mit Status 404, darum nicht diese Datei).
 */
const HUELLE = `${basis}/`;
/*
 * Nur Dateien, nicht die vorab gebauten Seiten: GitHub Pages leitet Pfade wie
 * „/leitung“ (Datei und Ordner gleichen Namens) um, und eine einzige fehlende
 * Antwort ließe die ganze Installation scheitern. Jeder Seitenaufruf bekommt
 * die Hülle; sie unterscheidet sich von den Seiten nur durch Vorlade-Hinweise.
 */
/*
 * Schriften liegen als .woff2 und .woff vor (Themes-Editor 6.12.). Jeder
 * Browser mit Service Worker kann woff2 und fragt das alte .woff nie an:
 * Es bleibt aus dem Paket (spart etwa 600 KB).
 */
const dateien = [...immutable, ...assets]
	.filter((d) => !d.path.endsWith('.woff'))
	.map((d) => mitBasis(basis, d.path));
/* Welten der Themes erst bei Bedarf (siehe `istThemeWelt`). pdf.js steht gar
 * nicht in der Liste: es liegt unter `_app/pdfjs/` (Block E2b, vite.config.ts). */
const nachladen = new Set(dateien.filter(istThemeWelt));
const paket = new Set([...dateien.filter((d) => !nachladen.has(d)), HUELLE]);

/*
 * Einmaliger Umstieg (E2b, 19.12.): Service Worker vor E2b lieferten Seiten
 * aus dem Speicher und hielten so die alte App fest (Neulade-Schleife auf
 * neuen Seiten). Ist noch keiner mit „Netz zuerst“ da (Marke fehlt), übernimmt
 * dieser sofort statt auf „Aktualisieren“ zu warten. Danach gilt wieder der
 * gewohnte Ablauf (E-P9e2-3). Die Marke heißt nicht „hub-…“, damit `activate`
 * sie nicht mit den alten Speichern löscht.
 */
const MARKE_NETZ_ZUERST = 'jh-netz-zuerst';

self.addEventListener('install', (ereignis) => {
	ereignis.waitUntil(
		(async () => {
			const speicher = await caches.open(SPEICHER);
			await speicher.addAll([...paket]);
			if (!(await caches.has(MARKE_NETZ_ZUERST))) {
				await caches.open(MARKE_NETZ_ZUERST);
				await self.skipWaiting();
			}
		})()
	);
});

self.addEventListener('activate', (ereignis) => {
	ereignis.waitUntil(
		(async () => {
			for (const name of await caches.keys())
				if (name.startsWith('hub-') && name !== SPEICHER) await caches.delete(name);
			await self.clients.claim();
		})()
	);
});

/** Nur mit einem einzigen Tab: Andere könnten noch die alte Version offen haben und ihre Dateien brauchen. */
async function leiseUebernehmen(): Promise<void> {
	const offen = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
	if (offen.length <= 1) await self.skipWaiting();
}

// Die Seite bittet nach dem Klick auf „Aktualisieren“ um die Übernahme (E-P9e2-3).
self.addEventListener('message', (ereignis) => {
	const art = (ereignis.data as { art?: string } | null)?.art;
	if (art === 'uebernehmen') void self.skipWaiting();
	else if (art === 'version') ereignis.ports[0]?.postMessage(version);
	else if (art === 'leise') ereignis.waitUntil(leiseUebernehmen());
});

/*
 * Nachrichten aufs Handy (Entscheidung 0055): Der Push-Dienst weckt uns nur, was es
 * gibt, sagt unser Server. Ohne Antwort steht ein allgemeiner Satz da, denn nach dem
 * Wecken muss immer etwas erscheinen, sonst nimmt der Browser die Erlaubnis zurück.
 */
type Nachricht = { nr: number; titel: string; text: string; weg: string };
const ALLGEMEIN: Nachricht = {
	...{ nr: 0, titel: 'Jungschar-Hub', text: 'Es gibt etwas Neues.', weg: '/kalender' }
};
async function neues(): Promise<Nachricht[]> {
	try {
		const r = await fetch(`${API}/api/push/neues`, {
			method: 'POST',
			credentials: 'same-origin',
			cache: 'no-store',
			headers: { 'Content-Type': 'application/json' },
			body: '{}',
			signal: AbortSignal.timeout(10_000)
		});
		const { meldungen } = (await r.json()) as { meldungen?: Nachricht[] };
		return meldungen?.length ? meldungen : [ALLGEMEIN];
	} catch {
		return [ALLGEMEIN];
	}
}
self.addEventListener('push', (ereignis) => {
	ereignis.waitUntil(
		(async () => {
			for (const m of await neues())
				await self.registration.showNotification(m.titel, {
					...{ body: m.text, tag: `jungschar-${m.nr}`, lang: 'de-AT' },
					...{ icon: `${basis}/icons/icon-192.png`, data: m.weg }
				});
		})()
	);
});

async function oeffnen(weg: unknown): Promise<void> {
	// Nur eigene Seiten, auch wenn in der Nachricht einmal etwas anderes stünde.
	const ziel = typeof weg === 'string' && /^\/[a-z]/.test(weg) ? weg : '/';
	const fenster = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
	const da = fenster.find((f) => new URL(f.url).origin === self.location.origin);
	if (da) {
		await da.focus();
		// Die App wechselt selbst die Seite, damit Getipptes nicht verloren geht.
		da.postMessage({ art: 'oeffnen', weg: ziel });
	} else await self.clients.openWindow(`${basis}${ziel}`);
}
self.addEventListener('notificationclick', (ereignis) => {
	ereignis.notification.close();
	ereignis.waitUntil(oeffnen(ereignis.notification.data));
});

async function ausSpeicher(pfad: string, anfrage: Request): Promise<Response> {
	const speicher = await caches.open(SPEICHER);
	return (await speicher.match(pfad)) ?? fetch(anfrage);
}

/** Aus dem Speicher, sonst aus dem Netz und dann speichern. */
async function nachgeladen(pfad: string, anfrage: Request): Promise<Response> {
	const speicher = await caches.open(SPEICHER);
	const da = await speicher.match(pfad);
	if (da) return da;
	const antwort = await fetch(anfrage);
	if (antwort.ok) await speicher.put(pfad, antwort.clone());
	return antwort;
}

/*
 * Seitenaufrufe zuerst aus dem Netz (E2b, 19.12.): Vorher kam immer die
 * gespeicherte Hülle. Wartete nach einem Deploy schon ein neuer Service
 * Worker, lieferte der alte weiter die alte App aus; die kannte neue Seiten
 * nicht, lud die Seite neu und bekam wieder die alte Hülle (Neulade-Schleife
 * in Brave). Jetzt die frische Seite, und nur ohne Netz oder nach
 * `NETZ_FRIST` die gespeicherte Hülle. GitHub Pages liefert tiefe Links als
 * 404.html mit Status 404: Auch das ist die App, also gilt jede HTML-Antwort.
 */
const NETZ_FRIST = 3500;

async function seite(anfrage: Request): Promise<Response> {
	const speicher = await caches.open(SPEICHER);
	const huelle = () => speicher.match(HUELLE);
	try {
		const antwort = await Promise.race([
			fetch(anfrage),
			new Promise<never>((_, nein) => setTimeout(() => nein(new Error('Frist')), NETZ_FRIST))
		]);
		if (istAppSeite(antwort.status, antwort.headers.get('content-type'))) return antwort;
		return (await huelle()) ?? antwort;
	} catch {
		return (await huelle()) ?? Response.error();
	}
}

self.addEventListener('fetch', (ereignis) => {
	const anfrage = ereignis.request;
	const pfad = seitenPfad(new URL(anfrage.url).pathname, basis);
	const was = strategie({
		methode: anfrage.method,
		url: new URL(pfad, anfrage.url).href,
		herkunft: self.location.origin,
		basis,
		istNavigation: anfrage.mode === 'navigate',
		paket,
		nachladen
	});
	if (was === 'paket') ereignis.respondWith(ausSpeicher(pfad, anfrage));
	else if (was === 'nachladen') ereignis.respondWith(nachgeladen(pfad, anfrage));
	else if (was === 'seite') ereignis.respondWith(seite(anfrage));
});
