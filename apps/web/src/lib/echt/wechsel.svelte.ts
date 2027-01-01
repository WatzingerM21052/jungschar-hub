import type { WechselKind, WechselQuelle } from '../gruppe/wechselQuelle';
import { absageText, type EchtesKind } from '../testraum/kinder';
import {
	amServerVorschlagen,
	amServerWechsel,
	wechselHolen,
	wechselTag,
	type ServerWechsel,
	type WechselStand
} from '../testraum/wechsel';
import { rechtFehlt } from './offen.svelte';

/* Offene Gruppenwechsel der eigenen Gruppen, für die Gruppenseite und die Glocke. */
const stand = $state<{ da: WechselStand | null }>({ da: null });

/** Nur die jüngste Anfrage zählt. */
let anfrage = 0;
export async function wechselLaden(): Promise<boolean> {
	const diese = ++anfrage;
	const neu = await wechselHolen();
	if (neu && diese === anfrage) stand.da = neu;
	return neu !== null;
}
/** `null`: noch nie geladen. Das ist nicht dasselbe wie „nichts da“. */
export const wechselStand = (): WechselStand | null => stand.da;
/** Kinder, die in diese Gruppe wollen, die ältesten Vorschläge zuerst. */
export const ankommend = (gruppe: string): ServerWechsel[] =>
	stand.da?.wechsel.filter((w) => w.nach === gruppe) ?? [];

/** Nur für Tests. */
export function wechselSetzen(da: WechselStand | null): void {
	anfrage++;
	stand.da = da;
}

export const alsWechselKind = (k: EchtesKind): WechselKind => ({
	id: k.id,
	vorname: k.vorname,
	nachname: k.nachname,
	geburtsdatum: k.geburtsdatum ?? undefined,
	gruppen: k.gruppen,
	status: k.status
});

/** Jahreswechsel einer Gruppe im echten Konto. */
export function serverWechselQuelle(
	gruppe: string,
	kinder: () => readonly EchtesKind[],
	onkind: (id: string) => void
): WechselQuelle {
	const liste = $derived(kinder().map(alsWechselKind));
	const wechsel = $derived(
		(stand.da?.wechsel ?? []).map((w) => ({
			id: w.id,
			kindId: w.kind,
			vonGruppe: w.von,
			nachGruppe: w.nach,
			vonId: '',
			vonName: w.vonName,
			datum: wechselTag(w)
		}))
	);
	return {
		get kinder() {
			return liste;
		},
		get gruppen() {
			return stand.da?.gruppen ?? [];
		},
		get wechsel() {
			return wechsel;
		},
		get gesperrt() {
			return rechtFehlt('wechsel');
		},
		async senden(kind, nach) {
			const e = await amServerVorschlagen({ kind, von: gruppe, nach });
			if (e.art === 'ok') return undefined;
			await wechselLaden();
			return absageText(e);
		},
		gesendet() {
			void wechselLaden();
			return undefined;
		},
		async zurueckziehen(id) {
			const e = await amServerWechsel('zurueckziehen', id);
			await wechselLaden();
			return absageText(e);
		},
		onkind
	};
}
