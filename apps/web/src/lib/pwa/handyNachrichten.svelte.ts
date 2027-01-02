/**
 * Nachrichten aufs Handy im echten Konto (Entscheidung 0055), je Gerät ein- und
 * auszuschalten. Der Push-Dienst weckt nur, den Text holt der Service Worker bei uns.
 */
import { holen, ruf, type Antwort } from '../testraum/konto';
import { meineInstallLage } from './zustand.svelte';

/** Worüber man etwas hören will, gilt fürs Konto. Die Standards stehen am Server. */
export type HandyThema =
	'absagen' | 'aenderungen' | 'dienste' | 'termine' | 'neuigkeiten' | 'anfragen';
export type HandyThemen = Record<HandyThema, boolean>;

type Stand =
	| { moeglich: false }
	| { moeglich: true; schluessel: string; adresse: string | null; themen: HandyThemen };

export const handy = $state({
	/** Der Server kann Nachrichten schicken. */
	moeglich: false,
	schluessel: '',
	/** Auf diesem Gerät eingeschaltet. */
	an: false,
	themen: {} as HandyThemen
});

/** Wer es auf diesem Gerät eingeschaltet hat. Nur dann gilt es nach dem nächsten Login weiter. */
const MERKER = 'jungschar-hub:handy-nachrichten';
const gemerkt = (): string | null => {
	try {
		return localStorage.getItem(MERKER);
	} catch {
		return null;
	}
};
const merken = (konto: string | null) => {
	try {
		if (konto) localStorage.setItem(MERKER, konto);
		else localStorage.removeItem(MERKER);
	} catch {
		// Ohne Speicher gilt es nur bis zum nächsten Login.
	}
};

export type HandyLage = 'geht' | 'abgelehnt' | 'zuerst-installieren' | 'geht-nicht';
/** Apple erlaubt Nachrichten nur in der installierten App. */
export function handyLage(): HandyLage {
	if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window))
		return meineInstallLage() === 'ios' ? 'zuerst-installieren' : 'geht-nicht';
	return Notification.permission === 'denied' ? 'abgelehnt' : 'geht';
}

const aus64 = (s: string) =>
	Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (z) => z.charCodeAt(0));
const gleich = (a: ArrayBuffer | null | undefined, b: Uint8Array) => {
	const x = a && new Uint8Array(a);
	return !!x && x.length === b.length && x.every((w, i) => w === b[i]);
};

async function abonnieren(): Promise<PushSubscription> {
	const sw = await navigator.serviceWorker.ready;
	const applicationServerKey = aus64(handy.schluessel);
	const da = await sw.pushManager.getSubscription();
	if (da && gleich(da.options.applicationServerKey, applicationServerKey)) return da;
	// Der Server hat einen neuen Schlüssel: Das alte Abo nützt nichts mehr.
	await da?.unsubscribe();
	return sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
}

const anmelden = async (): Promise<Antwort<unknown>> =>
	ruf('/an', { adresse: (await abonnieren()).endpoint }, 'push');

export async function handyLaden(konto: string): Promise<void> {
	const s = await holen<Stand>('/push');
	if (!s) return;
	handy.moeglich = s.moeglich;
	if (!s.moeglich) return;
	Object.assign(handy, { schluessel: s.schluessel, themen: s.themen });
	const erlaubt = handyLage() === 'geht' && Notification.permission === 'granted';
	handy.an = erlaubt && !!s.adresse;
	if (!erlaubt || gemerkt() !== konto) return;
	// Neuer Login oder neue Adresse vom Browser: still weiterführen.
	try {
		const sw = await navigator.serviceWorker.getRegistration();
		const da = await sw?.pushManager.getSubscription();
		if (sw && (!da || da.endpoint !== s.adresse)) handy.an = (await anmelden()).art === 'ok';
	} catch {
		handy.an = false;
	}
}

/** Nur nach einem Tipp aufrufen: Der Browser fragt dann um Erlaubnis. */
export async function handyEinschalten(konto: string): Promise<'ok' | 'abgelehnt' | 'fehler'> {
	if ((await Notification.requestPermission()) !== 'granted') return 'abgelehnt';
	try {
		if ((await anmelden()).art !== 'ok') return 'fehler';
	} catch {
		return 'fehler';
	}
	merken(konto);
	handy.an = true;
	return 'ok';
}

export async function handyAusschalten(): Promise<boolean> {
	if ((await ruf('/aus', {}, 'push')).art !== 'ok') return false;
	merken(null);
	handy.an = false;
	try {
		const sw = await navigator.serviceWorker.getRegistration();
		await (await sw?.pushManager.getSubscription())?.unsubscribe();
	} catch {
		// Der Server schickt nichts mehr, das reicht.
	}
	return true;
}

export async function handyThemaSetzen(thema: HandyThema, an: boolean): Promise<boolean> {
	if ((await ruf('/thema', { thema, an }, 'push')).art !== 'ok') return false;
	handy.themen[thema] = an;
	return true;
}
