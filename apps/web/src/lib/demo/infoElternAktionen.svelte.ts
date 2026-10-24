/**
 * Eltern freiwillig informiert halten (Paket 5d, Entscheidung des
 * Projektinitiators vom 24.10.2026). Eigenes Modul, damit `zustand.svelte.ts`
 * schlank bleibt: Es importiert selbst nie `auswahl.svelte.ts` oder eines der
 * `*Aktionen.svelte.ts`-Module, die Aktionen hier dürfen beides importieren.
 *
 * Die Kopplung ist kein Eintrag in `kind.eltern` (der gibt volle
 * Eltern-Rechte), sondern eine eigene, nur lesende Sicht in
 * `kind.infoEltern`. Nur das Mitglied selbst erzeugt und ändert sie, nie die
 * GL oder die Verwaltung.
 */
import { codeErzeugen, demo, protokollieren } from './zustand.svelte';
import { anmerkungFehler, infoKopplungErlaubt, infoSichtFuer } from '../verwaltung/infoEltern';
import type { InfoKopplung, InfoSicht, Kind } from '../verwaltung/modell';

const findKind = (kindId: string) => demo.kinder.find((k) => k.id === kindId);

/** Das Konto des angemeldeten Kontos (`demo.kontoId`), falls vorhanden. */
function meinKonto() {
	return demo.kontoId ? demo.konten.find((k) => k.id === demo.kontoId) : undefined;
}

/**
 * „Mitglied“ (Spez. Paket 5d): `demo.rolle` ist ein Konto mit `art:
 * 'mitglied'`, `kind.selbst === demo.kontoId`. Die Leitung nie. Ob das Konto
 * noch `infoKopplungErlaubt` ist (volljährig), prüft nur `infoEinladen`
 * selbst (die anderen Aktionen ändern nur eine schon bestehende Kopplung, die
 * es ohne diese Voraussetzung nie gegeben hätte).
 */
function istMitglied(kind: Kind): boolean {
	if (demo.rolle === 'leitung') return false;
	return meinKonto()?.art === 'mitglied' && kind.selbst === demo.kontoId;
}

/**
 * Mitglied erzeugt einen Einladungs-Link für die Eltern, mit der gewählten
 * Sicht (Spez. §A: Termine/Aktionen immer dabei, Pass/Notfallkarte/Anmerkung
 * wählbar). Ersetzt eine noch offene `info`-Einladung desselben Kindes.
 * Unbekanntes Kind, falsche Rolle oder nicht (mehr) `infoKopplungErlaubt`:
 * `null`.
 */
export function infoEinladen(
	kindId: string,
	sicht: InfoSicht,
	anmerkenErlaubt: boolean,
	stichtag: string
): string | null {
	const kind = findKind(kindId);
	if (!kind || !istMitglied(kind) || !infoKopplungErlaubt(kind, stichtag)) return null;

	const gruppe = demo.gruppen.find((g) => g.id === kind.gruppen[0]);
	const code = codeErzeugen(gruppe?.name ?? '');
	// Protokolliert wird vor dem Entfernen der alten Einladung (wie
	// Gesamt-Review F6 bei `trennenEinladen`).
	protokollieren('info-eingeladen', { kindId });
	demo.einladungen = demo.einladungen.filter(
		(e) => !(e.kindId === kindId && e.art === 'info' && !e.eingeloest)
	);
	demo.einladungen.push({
		code,
		kindId,
		erstellt: stichtag,
		eingeloest: false,
		art: 'info',
		info: { sicht: { ...sicht }, anmerkenErlaubt }
	});
	return code;
}

/**
 * Mitglied ändert eine bestehende Kopplung: Sicht und/oder ob Anmerkungen
 * erlaubt sind. Nimmt es `anmerkenErlaubt` weg, wird eine vorhandene
 * Anmerkung entfernt (protokolliert, bevor sie verschwindet, nie der Text).
 * Ändert sich nichts, `false` ohne Protokoll. Unbekanntes Kind, falsche Rolle
 * oder keine Kopplung zu `kontoId`: `false`.
 */
export function infoAendern(
	kindId: string,
	kontoId: string,
	sicht: InfoSicht,
	anmerkenErlaubt: boolean
): boolean {
	const kind = findKind(kindId);
	if (!kind || !istMitglied(kind)) return false;
	const kopplung = infoSichtFuer(kind, kontoId);
	if (!kopplung) return false;

	const sichtGleich =
		kopplung.sicht.pass === sicht.pass && kopplung.sicht.notfallkarte === sicht.notfallkarte;
	if (sichtGleich && kopplung.anmerkenErlaubt === anmerkenErlaubt) return false;

	if (kopplung.anmerkenErlaubt && !anmerkenErlaubt && kopplung.anmerkung !== undefined) {
		protokollieren('info-anmerkung-geloescht', { kindId });
		kopplung.anmerkung = undefined;
	}
	kopplung.sicht = { ...sicht };
	kopplung.anmerkenErlaubt = anmerkenErlaubt;
	protokollieren('info-geaendert', { kindId });
	return true;
}

/**
 * Mitglied löst eine Kopplung: Zuerst protokollieren, dann die Kopplung samt
 * Anmerkung entfernen. Unbekanntes Kind, falsche Rolle oder keine Kopplung zu
 * `kontoId`: `false`.
 */
export function infoLoesen(kindId: string, kontoId: string): boolean {
	const kind = findKind(kindId);
	if (!kind || !istMitglied(kind)) return false;
	if (!infoSichtFuer(kind, kontoId)) return false;

	protokollieren('info-geloest', { kindId });
	kind.infoEltern = (kind.infoEltern ?? []).filter((k) => k.kontoId !== kontoId);
	return true;
}

/**
 * Das gekoppelte Eltern-Konto (`demo.kontoId`) setzt seine Anmerkung, nur mit
 * `anmerkenErlaubt`, bei einem aktiven Kind und nur, solange
 * `infoKopplungErlaubt` (noch) gilt (Fix-Runde M2: eine Kopplung darf nicht
 * weiterwirken, wenn das Mitglied inzwischen gesperrt ist oder die
 * Voraussetzung sonst wegfällt). Ersetzt eine etwaige eigene, ältere
 * Anmerkung. `anmerkungFehler` muss leer sein. Keine Kopplung, keine
 * Erlaubnis oder eine ungültige Anmerkung: `false`.
 */
export function anmerkungSetzen(kindId: string, text: string, stichtag: string): boolean {
	const kind = findKind(kindId);
	if (!kind || demo.rolle === 'leitung' || !demo.kontoId) return false;
	if (kind.status !== 'aktiv' || !infoKopplungErlaubt(kind, stichtag)) return false;
	const kopplung = infoSichtFuer(kind, demo.kontoId);
	if (!kopplung?.anmerkenErlaubt) return false;
	if (anmerkungFehler(text) !== undefined) return false;

	kopplung.anmerkung = { text: text.trim(), am: stichtag };
	protokollieren('info-anmerkung', { kindId });
	return true;
}

/**
 * Löscht die Anmerkung einer Kopplung: das Mitglied selbst (für jede
 * Kopplung), oder das gekoppelte Konto selbst für die eigene Anmerkung.
 * Zuerst protokollieren, dann entfernen, nie der Text. Keine vorhandene
 * Anmerkung oder keine der beiden Rollen: `false`.
 */
export function anmerkungLoeschen(kindId: string, kontoId: string): boolean {
	const kind = findKind(kindId);
	if (!kind) return false;
	const kopplung = infoSichtFuer(kind, kontoId);
	if (!kopplung?.anmerkung) return false;

	const darf = istMitglied(kind) || (demo.rolle !== 'leitung' && demo.kontoId === kontoId);
	if (!darf) return false;

	protokollieren('info-anmerkung-geloescht', { kindId });
	kopplung.anmerkung = undefined;
	return true;
}

/**
 * Für ein angemeldetes Eltern-Konto: die Kinder, die es freiwillig informiert
 * halten, samt der eigenen Kopplung. Nur aktive Kinder, für die
 * `infoKopplungErlaubt` am `stichtag` (noch) gilt; sonst liefert der
 * Selektor das Kind nicht. Leitung oder ohne Konto: leer.
 */
export function meineInfoKinder(stichtag: string): { kind: Kind; kopplung: InfoKopplung }[] {
	if (demo.rolle === 'leitung' || !demo.kontoId) return [];
	const kontoId = demo.kontoId;
	const ergebnis: { kind: Kind; kopplung: InfoKopplung }[] = [];
	for (const kind of demo.kinder) {
		if (kind.status !== 'aktiv' || !infoKopplungErlaubt(kind, stichtag)) continue;
		const kopplung = infoSichtFuer(kind, kontoId);
		if (kopplung) ergebnis.push({ kind, kopplung });
	}
	return ergebnis;
}
