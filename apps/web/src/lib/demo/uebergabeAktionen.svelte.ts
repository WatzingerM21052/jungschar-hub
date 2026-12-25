/**
 * Admin-Übergabe und Ursprungs-Admin (Spez. §1.2, Paket 7). Fällt der Admin
 * aus, beantragen zwei Verantwortliche gemeinsam, dass eine Verantwortliche
 * zusätzlich Admin wird. Jeder Admin kann 14 Tage lang widersprechen, danach
 * vollzieht `uebergabenPruefen` den Antrag. Die reinen Fristen stehen in
 * `verwaltung/uebergabe.ts`.
 *
 * Jede Aktion prüft ihre Rolle selbst (Leitungsansicht plus Stufe) und gibt
 * bei falscher Rolle `false`/`null` zurück, ohne Änderung und ohne
 * Protokoll. Ausnahme: `uebergabenPruefen` (siehe dort). Dieses Modul
 * importiert keine anderen `*Aktionen`-Module; `verwaltungAktionen` holt sich
 * umgekehrt `offeneUebergabenZurueckziehen` von hier.
 */
import { neueKennung } from '../kennung';
import { demo, protokollieren } from './zustand.svelte';
import { passwortStimmt } from './passwort';
import { demoStichtag } from './termine';
import { tagSchluessel } from '../kalender';
import { STUFE_TEXT, type Person, type Uebergabeantrag } from '../verwaltung/modell';
import {
	entwurfVerfallen,
	offenerAntrag,
	paarGesperrtBis,
	vollzugFaellig
} from '../verwaltung/uebergabe';

/** Stichtag, wenn eine Aufruferin keinen mitgibt (wie in den Seiten). */
// Nur ein einmal gelesenes Datum, kein reaktiver Zustand.
// eslint-disable-next-line svelte/prefer-svelte-reactivity
export const heuteDemo = (): string => demoStichtag(tagSchluessel(new Date()));

/** Die angemeldete Person in der Leitungsansicht, sonst `undefined`. */
function ichAlsLeitung(): Person | undefined {
	if (demo.rolle !== 'leitung') return undefined;
	return demo.personen.find((p) => p.id === demo.ichId);
}

/** Verantwortliche (nicht Admin) in der Leitungsansicht. */
function ichVerantwortlich(): Person | undefined {
	const ich = ichAlsLeitung();
	return ich?.stufe === 'verantwortlich' ? ich : undefined;
}

/** Admin in der Leitungsansicht. */
function ichAdmin(): Person | undefined {
	const ich = ichAlsLeitung();
	return ich?.stufe === 'admin' ? ich : undefined;
}

/** Ursprungs-Admin in der Leitungsansicht. */
function ichUrsprung(): Person | undefined {
	const ich = ichAdmin();
	return ich?.ursprung ? ich : undefined;
}

const personPerId = (id: string) => demo.personen.find((p) => p.id === id);
const istOffen = (a: Uebergabeantrag) => a.status === 'entwurf' || a.status === 'laeuft';

/**
 * Ohne eigene Rollenprüfung, nur für andere Aktionen nach deren Prüfung
 * (`rolleNehmen`, `stufeSetzen`, `adminHerabstufen`, `sperreAufheben`): Ist
 * `personId` Ziel, Antragstellerin oder Bestätigerin eines offenen Antrags,
 * wird er zurückgezogen (protokolliert als die handelnde Person). Sonst
 * könnte jemand über einen alten Antrag Admin werden. Gibt die Anzahl zurück.
 */
export function offeneUebergabenZurueckziehen(personId: string, stichtag: string): number {
	let n = 0;
	for (const a of demo.uebergaben) {
		if (!istOffen(a)) continue;
		if (a.zielId !== personId && a.vonId !== personId && a.bestaetigtVonId !== personId) continue;
		// Eigener Satz statt „zurückgezogen“: Die handelnde Person hat den Antrag
		// nicht selbst gestellt (Review Paket 7).
		protokollieren('uebergabe-beendet', { zielPersonId: a.zielId });
		a.status = 'zurueckgezogen';
		a.erledigt = stichtag;
		n++;
	}
	return n;
}

/**
 * Verantwortliche (nicht Admin): stellt einen Antrag, dass `zielId` (stufe
 * 'verantwortlich', auch sie selbst) zusätzlich Admin wird. Kein offener
 * Antrag erlaubt. Die Sperre prüft erst das Bestätigen: Beim Beantragen steht
 * die zweite Person noch nicht fest. Gibt die ID des Antrags zurück.
 */
export function uebergabeBeantragen(zielId: string, stichtag: string): string | null {
	const ich = ichVerantwortlich();
	if (!ich) return null;
	if (personPerId(zielId)?.stufe !== 'verantwortlich') return null;
	if (offenerAntrag(demo.uebergaben)) return null;
	const id = neueKennung('u');
	demo.uebergaben.push({
		id,
		zielId,
		vonId: ich.id,
		vonName: ich.name,
		gestellt: stichtag,
		status: 'entwurf'
	});
	protokollieren('uebergabe-beantragt', { zielPersonId: zielId });
	return id;
}

/**
 * Eine andere Verantwortliche als `vonId` bestätigt einen Entwurf. Schon
 * verfallene Entwürfe (auch wenn `uebergabenPruefen` noch nicht lief), ein
 * gesperrtes Paar oder eine Zielperson, die nicht mehr Verantwortliche ist:
 * `false`. Startet die Frist von 14 Tagen.
 */
export function uebergabeBestaetigen(id: string, stichtag: string): boolean {
	const ich = ichVerantwortlich();
	if (!ich) return false;
	const a = demo.uebergaben.find((x) => x.id === id);
	if (!a || a.status !== 'entwurf') return false;
	if (entwurfVerfallen(a, stichtag)) return false;
	if (a.vonId === ich.id) return false;
	if (paarGesperrtBis(demo.uebergaben, a.vonId, ich.id, stichtag)) return false;
	if (personPerId(a.zielId)?.stufe !== 'verantwortlich') return false;
	a.bestaetigtVonId = ich.id;
	a.bestaetigtVonName = ich.name;
	a.bestaetigt = stichtag;
	a.status = 'laeuft';
	protokollieren('uebergabe-bestaetigt', { zielPersonId: a.zielId });
	return true;
}

/** Antragstellerin oder Bestätigerin ziehen zurück (entwurf oder laeuft). */
export function uebergabeZurueckziehen(id: string, stichtag: string): boolean {
	const ich = ichAlsLeitung();
	if (!ich) return false;
	const a = demo.uebergaben.find((x) => x.id === id);
	if (!a || !istOffen(a)) return false;
	if (a.vonId !== ich.id && a.bestaetigtVonId !== ich.id) return false;
	protokollieren('uebergabe-zurueckgezogen', { zielPersonId: a.zielId });
	a.status = 'zurueckgezogen';
	a.erledigt = stichtag;
	return true;
}

/** Jeder Admin widerspricht einem laufenden Antrag. Startet die 90-Tage-Sperre. */
export function uebergabeWidersprechen(id: string, stichtag: string): boolean {
	if (!ichAdmin()) return false;
	const a = demo.uebergaben.find((x) => x.id === id);
	if (!a || a.status !== 'laeuft') return false;
	protokollieren('uebergabe-widersprochen', { zielPersonId: a.zielId });
	a.status = 'widersprochen';
	a.erledigt = stichtag;
	return true;
}

/**
 * Ein Admin hebt die Sperre nach einem Widerspruch vorzeitig auf (nur solange
 * sie noch gilt). Mit `mitRolleNehmen` werden beide Antragstellenden GL,
 * nicht gelöscht: je Person zuerst `stufe-geaendert` protokolliert, dann die
 * Stufe geändert, danach hängt kein offener Antrag mehr an ihnen. Wer
 * inzwischen Admin ist oder fehlt, bleibt unberührt.
 */
export function sperreAufheben(id: string, mitRolleNehmen: boolean, stichtag: string): boolean {
	if (!ichAdmin()) return false;
	const a = demo.uebergaben.find((x) => x.id === id);
	if (!a || a.status !== 'widersprochen' || !a.bestaetigtVonId) return false;
	if (!paarGesperrtBis([a], a.vonId, a.bestaetigtVonId, stichtag)) return false;
	protokollieren('uebergabe-sperre-aufgehoben', { zielPersonId: a.zielId });
	a.sperreAufgehoben = stichtag;
	if (mitRolleNehmen) {
		for (const personId of [a.vonId, a.bestaetigtVonId]) {
			const person = personPerId(personId);
			if (!person || person.stufe !== 'verantwortlich') continue;
			protokollieren('stufe-geaendert', {
				zielPersonId: personId,
				aenderung: `${STUFE_TEXT.verantwortlich} → ${STUFE_TEXT.gl}`
			});
			person.stufe = 'gl';
			offeneUebergabenZurueckziehen(personId, stichtag);
		}
	}
	return true;
}

/**
 * Ersatz für einen zeitgesteuerten Systemjob (im Backend #38 ein Cronjob):
 * Darum **ohne Rollenprüfung**, idempotent, und nur beim Laden des
 * Leitungs-Layouts aufgerufen (`routes/leitung/+layout.svelte`), egal wer
 * gerade angemeldet ist. Verfallene Entwürfe werden 'verfallen'; fällige
 * laufende Anträge machen die Zielperson zusätzlich zum Admin (ohne
 * `ursprung`; Einschränkung und Einteilungen fallen weg, wie bei
 * `stufeSetzen` zur Verantwortlichen), aber nur, wenn sie noch existiert und
 * noch 'verantwortlich' ist, sonst 'verfallen'. Alles protokolliert als
 * System (`{ alsSystem: true }`), vor der Änderung. Gibt die Anzahl der
 * geänderten Anträge zurück.
 */
export function uebergabenPruefen(stichtag: string): number {
	const system = { alsSystem: true };
	let n = 0;
	for (const a of demo.uebergaben) {
		if (entwurfVerfallen(a, stichtag)) {
			protokollieren('uebergabe-verfallen', { zielPersonId: a.zielId }, system);
			a.status = 'verfallen';
			a.erledigt = stichtag;
			n++;
			continue;
		}
		if (!vollzugFaellig(a, stichtag)) continue;
		const ziel = personPerId(a.zielId);
		// Zusätzliche Absicherung: Beide Antragstellenden müssen noch Verantwortliche
		// (oder inzwischen Admin) sein. Rolle nehmen/Herabstufen zieht den Antrag
		// zwar schon zurück, direkt geänderte Daten fängt das hier ab.
		const traegt = (id: string | undefined) => {
			const s = personPerId(id ?? '')?.stufe;
			return s === 'verantwortlich' || s === 'admin';
		};
		if (
			!ziel ||
			ziel.stufe !== 'verantwortlich' ||
			!traegt(a.vonId) ||
			!traegt(a.bestaetigtVonId)
		) {
			protokollieren('uebergabe-verfallen', { zielPersonId: a.zielId }, system);
			a.status = 'verfallen';
			a.erledigt = stichtag;
			n++;
			continue;
		}
		protokollieren('uebergabe-vollzogen', { zielPersonId: ziel.id }, system);
		adminMachen(ziel, system);
		a.status = 'vollzogen';
		a.erledigt = stichtag;
		n++;
	}
	return n;
}

/**
 * Macht eine Verantwortliche zum Admin (ohne `ursprung`). Einschränkungen und
 * Einteilungen fallen weg, wie bei `stufeSetzen` zur Verantwortlichen. Ohne
 * eigene Rollenprüfung: nur nach der Prüfung des Aufrufers.
 */
function adminMachen(ziel: Person, optionen?: { alsSystem?: boolean }) {
	for (const e of demo.einteilungen.filter((x) => x.personId === ziel.id)) {
		protokollieren('einteilung-entfernt', { zielPersonId: ziel.id }, optionen);
		demo.einteilungen = demo.einteilungen.filter((x) => x.id !== e.id);
	}
	ziel.eingeschraenkt = undefined;
	ziel.stufe = 'admin';
}

/**
 * Ein Ursprungs-Admin macht eine Verantwortliche sofort zum Admin, nach
 * Eingabe des eigenen Passworts (Entscheidung 30.10., Paket 7c: wenn es
 * schneller gehen muss als 14 Tage). Ist sie Ziel eines offenen Antrags, gilt
 * das als Zustimmung zum Antrag (`uebergabe-zugestimmt`), sonst als
 * Ernennung (`admin-ernannt`).
 */
export function zumAdminErnennen(
	personId: string,
	passwort: string,
	stichtag: string = heuteDemo()
): boolean {
	const ich = ichUrsprung();
	if (!ich || !passwortStimmt(passwort)) return false;
	const person = personPerId(personId);
	if (!person || person.stufe !== 'verantwortlich') return false;
	const antrag = demo.uebergaben.find((a) => istOffen(a) && a.zielId === personId);
	if (antrag) {
		protokollieren('uebergabe-zugestimmt', { zielPersonId: personId });
		antrag.status = 'vollzogen';
		antrag.erledigt = stichtag;
	} else {
		protokollieren('admin-ernannt', { zielPersonId: personId });
	}
	adminMachen(person);
	return true;
}

/**
 * Ein Ursprungs-Admin stimmt einem offenen Antrag (Entwurf oder laufend)
 * sofort zu: Die Zielperson wird gleich Admin, ohne die 14 Tage abzuwarten.
 */
export function uebergabeZustimmen(id: string, passwort: string, stichtag: string): boolean {
	if (!ichUrsprung()) return false;
	const a = demo.uebergaben.find((x) => x.id === id);
	if (!a || !istOffen(a)) return false;
	return zumAdminErnennen(a.zielId, passwort, stichtag);
}

/**
 * Der Ursprungs-Admin stuft einen anderen Admin (nicht den Ursprungs-Admin,
 * nicht sich selbst) zur Verantwortlichen herab.
 */
export function adminHerabstufen(personId: string): boolean {
	const ich = ichUrsprung();
	if (!ich) return false;
	const person = personPerId(personId);
	if (!person || person.id === ich.id) return false;
	if (person.stufe !== 'admin' || person.ursprung) return false;
	protokollieren('admin-herabgestuft', { zielPersonId: personId });
	person.stufe = 'verantwortlich';
	offeneUebergabenZurueckziehen(personId, heuteDemo());
	return true;
}

export type UrsprungModus = 'zusaetzlich' | 'ersetzen';

/**
 * Ein Ursprungs-Admin macht einen anderen Admin (noch ohne Ursprungs-Rolle)
 * zum Ursprungs-Admin (Entscheidung 30.10., Paket 7b/7c). Zur Absicherung:
 * eigenen Namen und den der Zielperson genau eintippen und das eigene
 * Passwort eingeben. Dann wählt man: `zusaetzlich` (es gibt danach mehrere
 * Ursprungs-Admins) oder `ersetzen` (man selbst ist danach normaler Admin).
 */
export function ursprungWeitergeben(
	personId: string,
	eigenerName: string,
	zielName: string,
	passwort: string,
	modus: UrsprungModus
): boolean {
	const ich = ichUrsprung();
	if (!ich || !passwortStimmt(passwort)) return false;
	const person = personPerId(personId);
	if (!person || person.id === ich.id || person.stufe !== 'admin' || person.ursprung) return false;
	if (eigenerName.trim() !== ich.name || zielName.trim() !== person.name) return false;
	if (modus === 'ersetzen') {
		protokollieren('ursprung-weitergegeben', { zielPersonId: personId });
		delete ich.ursprung;
	} else {
		protokollieren('ursprung-hinzugefuegt', { zielPersonId: personId });
	}
	person.ursprung = true;
	return true;
}

/**
 * Ein Ursprungs-Admin gibt die eigene Ursprungs-Rolle ab und bleibt normaler
 * Admin. Nur, wenn danach noch ein anderer Ursprungs-Admin da ist: Es gibt
 * immer mindestens einen, und niemand kann einem anderen die Rolle nehmen.
 */
export function ursprungAbgeben(): boolean {
	const ich = ichUrsprung();
	if (!ich) return false;
	if (!demo.personen.some((p) => p.id !== ich.id && p.stufe === 'admin' && p.ursprung))
		return false;
	protokollieren('ursprung-abgegeben', { zielPersonId: ich.id });
	delete ich.ursprung;
	return true;
}

/** Bin ich Ursprungs-Admin (für „Jetzt zustimmen“ und „Zum Admin machen“)? */
export const ichBinUrsprung = (): boolean => !!ichUrsprung();

/** Gibt es außer mir noch einen Ursprungs-Admin? (für das eigene ⋯-Menü) */
export const weitererUrsprung = (): boolean => {
	const ich = ichUrsprung();
	return !!ich && demo.personen.some((p) => p.id !== ich.id && p.stufe === 'admin' && p.ursprung);
};

// --- Lesen für die Oberfläche (keine Änderung, kein Protokoll) ---------------

/** Der offene Antrag (Entwurf oder laufend), falls es einen gibt. */
export const offeneUebergabe = (): Uebergabeantrag | undefined => offenerAntrag(demo.uebergaben);

/** Laufender Antrag, den ich als Admin sehe (Hinweis oben im Leitungsraum). */
export const laufendeUebergabeFuerAdmin = (): Uebergabeantrag | undefined => {
	const a = offeneUebergabe();
	return a?.status === 'laeuft' && ichAdmin() ? a : undefined;
};

/**
 * Darf ich diesen Entwurf jetzt bestätigen? Dieselben Bedingungen wie
 * `uebergabeBestaetigen`, damit Knopf und „Bitte erledigen“ nur erscheinen,
 * wenn es auch klappt.
 */
export function darfUebergabeBestaetigen(a: Uebergabeantrag, stichtag: string): boolean {
	const ich = ichVerantwortlich();
	if (!ich || a.status !== 'entwurf' || a.vonId === ich.id) return false;
	if (entwurfVerfallen(a, stichtag)) return false;
	if (paarGesperrtBis(demo.uebergaben, a.vonId, ich.id, stichtag)) return false;
	return personPerId(a.zielId)?.stufe === 'verantwortlich';
}

/** Gesperrte Paare (widersprochen, Sperre läuft noch), mit dem letzten gesperrten Tag. */
export function aktiveSperren(stichtag: string): { antrag: Uebergabeantrag; bis: string }[] {
	return demo.uebergaben.flatMap((a) => {
		if (a.status !== 'widersprochen' || !a.bestaetigtVonId) return [];
		const bis = paarGesperrtBis([a], a.vonId, a.bestaetigtVonId, stichtag);
		return bis ? [{ antrag: a, bis }] : [];
	});
}
