/**
 * PWA-Zustand im Browser (Rework P9e2): Verbindung, wartende neue Version und
 * Installation. `pwaStarten()` läuft einmal im Wurzel-Layout und gibt eine
 * Funktion zum Aufräumen zurück. Im Dev-Server gibt es keinen Service Worker.
 */
import { dev } from '$app/env';
import { asset } from '$app/paths';
import { installLage, type InstallLage } from './strategie';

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

/** Die wartende Version übernehmen; danach lädt die Seite einmal neu. */
export function aktualisieren(): void {
	uebernahme = true;
	registrierung?.waiting?.postMessage({ art: 'uebernehmen' });
}

function wartendeVersionMerken(): void {
	// Ohne bisherigen Service Worker ist es der erste Besuch, keine „neue Version“.
	if (registrierung?.waiting && navigator.serviceWorker.controller) pwa.neueVersion = true;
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
	wartendeVersionMerken();
	registrierung.addEventListener('updatefound', () => {
		const neu = registrierung?.installing;
		neu?.addEventListener('statechange', () => {
			if (neu.state === 'installed') wartendeVersionMerken();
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
