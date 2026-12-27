/**
 * PWA-Zustand im Browser (Rework P9e2): Verbindung, wartende neue Version und
 * Installation. `pwaStarten()` läuft einmal im Wurzel-Layout und gibt eine
 * Funktion zum Aufräumen zurück. Im Dev-Server gibt es keinen Service Worker.
 */
import { dev, version } from '$app/env';
import { asset } from '$app/paths';
import { installLage, wartendeVersion, type InstallLage } from './strategie';

/** Das Ereignis, mit dem Chromium die Installation anbietet (nicht in den DOM-Typen). */
type InstallAngebot = Event & { prompt: () => Promise<void> };

export const pwa = $state({
	/** `navigator.onLine`; ohne Browser gilt „verbunden“. */
	online: true,
	/** Eine neue Version ist geladen und wartet auf „Aktualisieren“. */
	neueVersion: false,
	/** Der Browser bietet die Installation an. */
	angebot: false,
	/** Die App läuft installiert (eigenes Fenster) oder wurde gerade installiert. */
	installiert: false
});

let registrierung: ServiceWorkerRegistration | undefined;
let angebot: InstallAngebot | null = null;
let uebernahme = false;
let frist: ReturnType<typeof setTimeout> | undefined;
let zuletztGeprueft = 0;
const STUNDE = 3_600_000;

/** Welche Anzeige „App installieren“ zeigt (liest den Zustand, darum im `$derived`). */
export function meineInstallLage(): InstallLage {
	return installLage({
		installiert: pwa.installiert,
		angebot: pwa.angebot,
		userAgent: navigator.userAgent,
		touchPunkte: navigator.maxTouchPoints
	});
}

/** Den Dialog des Browsers zum Installieren öffnen. */
export async function installieren(): Promise<void> {
	if (!angebot) return;
	await angebot.prompt();
	// Das Angebot gilt nur einmal; kommt ein neues, meldet es der Browser wieder.
	angebot = null;
	pwa.angebot = false;
}

/** So lange darf die Übernahme dauern, dann lädt die Seite trotzdem neu (Seiten kommen zuerst aus dem Netz). */
const UEBERNAHME_FRIST = 4000;

/** Die wartende Version übernehmen; danach lädt die Seite einmal neu. */
export function aktualisieren(): void {
	const wartet = registrierung?.waiting;
	// Ein anderer Tab war schneller: Hier läuft nur noch die alte Seite.
	if (!wartet) return window.location.reload();
	uebernahme = true;
	wartet.postMessage({ art: 'uebernehmen' });
	frist = setTimeout(() => window.location.reload(), UEBERNAHME_FRIST);
}

/** Version eines Service Workers. `null`: keine Antwort, so alt sind nur Versionen vor dem 27.12. */
function versionVon(arbeiter: ServiceWorker): Promise<string | null> {
	return new Promise((fertig) => {
		const { port1, port2 } = new MessageChannel();
		port1.onmessage = (e) => fertig(String(e.data));
		setTimeout(() => fertig(null), 5000);
		arbeiter.postMessage({ art: 'version' }, [port2]);
	});
}

async function wartendeVersionMerken(): Promise<void> {
	const wartet = registrierung?.waiting;
	// Ohne bisherigen Service Worker ist es der erste Besuch, keine „neue Version“.
	if (!wartet || !navigator.serviceWorker.controller) return;
	const was = wartendeVersion(await versionVon(wartet), version);
	if (was === 'neuer') pwa.neueVersion = true;
	// Die Seite kam schon neu aus dem Netz: ohne Meldung und ohne Neuladen übernehmen.
	else if (was === 'gleich') wartet.postMessage({ art: 'leise' });
}

async function serviceWorkerAnmelden(): Promise<void> {
	if (dev || !navigator.serviceWorker) return;
	try {
		// Die Datei entsteht erst beim Bauen und liegt neben dem Manifest (gleicher Basis-Pfad).
		const adresse = asset('manifest.webmanifest').replace(/[^/]*$/, 'service-worker.js');
		registrierung = await navigator.serviceWorker.register(adresse);
	} catch {
		// Z. B. privates Fenster oder blockierter Service Worker: Die App läuft ohne.
		return;
	}
	// Gesperrte Service Worker (z. B. in Tests) melden sich ohne Fehler, aber ohne Ergebnis an.
	if (!registrierung) return;
	zuletztGeprueft = Date.now();
	void wartendeVersionMerken();
	registrierung.addEventListener('updatefound', () => {
		const neu = registrierung?.installing;
		neu?.addEventListener('statechange', () => {
			if (neu.state === 'installed') void wartendeVersionMerken();
		});
	});
}

export function pwaStarten(): () => void {
	const fenster = new AbortController();
	const optionen = { signal: fenster.signal };

	pwa.online = navigator.onLine;
	window.addEventListener('online', () => (pwa.online = true), optionen);
	window.addEventListener('offline', () => (pwa.online = false), optionen);

	pwa.installiert =
		window.matchMedia('(display-mode: standalone)').matches ||
		(navigator as Navigator & { standalone?: boolean }).standalone === true;
	window.addEventListener(
		'beforeinstallprompt',
		(ereignis) => {
			ereignis.preventDefault();
			angebot = ereignis as InstallAngebot;
			pwa.angebot = true;
		},
		optionen
	);
	window.addEventListener(
		'appinstalled',
		() => {
			angebot = null;
			pwa.angebot = false;
			pwa.installiert = true;
		},
		optionen
	);

	void serviceWorkerAnmelden();
	// Gesperrt (z. B. privates Fenster, Tests) ist `navigator.serviceWorker` leer, obwohl es das Feld gibt.
	const arbeiter = navigator.serviceWorker as ServiceWorkerContainer | undefined;
	if (arbeiter) {
		// Nach „Aktualisieren“ übernimmt der neue Service Worker: einmal neu laden.
		arbeiter.addEventListener(
			'controllerchange',
			() => {
				if (!uebernahme) return;
				uebernahme = false;
				clearTimeout(frist);
				window.location.reload();
			},
			optionen
		);
		// Zurück im Vordergrund: höchstens einmal je Stunde nach einer neuen Version sehen.
		document.addEventListener(
			'visibilitychange',
			() => {
				if (document.visibilityState !== 'visible' || !registrierung) return;
				if (Date.now() - zuletztGeprueft < STUNDE) return;
				zuletztGeprueft = Date.now();
				void registrierung.update().catch(() => {});
			},
			optionen
		);
	}
	return () => fenster.abort();
}
