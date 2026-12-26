import { resolve } from '$app/paths';
import type { GruppenQuelle } from '../gruppe/quelle';
import { erkennungsFoto, type FotoBetrachter } from '../verwaltung/erkennungsfoto';
import type { Kind, Verwaltungsgruppe } from '../verwaltung/modell';
import { tagSchluessel } from '../kalender';
import { ich, kinderDerGruppe } from './auswahl.svelte';
import { demoStichtag, type KalenderTermin } from './termine';
import {
	abzeichenEntfernen,
	abzeichenKatalogPflegbar,
	abzeichenTraeger,
	abzeichenVergeben,
	alleAbwesend,
	alleAnwesend,
	anwesenheitUmschalten,
	demo,
	glRechtFehlt,
	hatAbzeichenAm
} from './zustand.svelte';

/** Die Kinder einer Einteilung bei einer Aktion (Paket 5c), statt einer Gruppe. */
export type AktionsKinder = { termin: KalenderTermin; kinder: Kind[] };

/** Testversion: Alles steht im Demo-Speicher, dort gelten auch die Rechte. */
export function demoQuelle(
	woher: { gruppe: Verwaltungsgruppe } | { aktion: AktionsKinder },
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- einmal gelesen, kein Zustand
	heute = demoStichtag(tagSchluessel(new Date()))
): GruppenQuelle {
	const aktion = 'aktion' in woher ? woher.aktion : undefined;
	const gruppe = 'gruppe' in woher ? woher.gruppe : undefined;
	const kinder = () => (aktion ? aktion.kinder : kinderDerGruppe(gruppe!.id));
	// Foto nur über die zentrale Regel: Gruppenleitung der Gruppe des Kindes (Prüfliste F5).
	const betrachter = (): FotoBetrachter =>
		demo.rolle === 'leitung'
			? { art: 'leitung', person: ich(), gruppen: demo.gruppen }
			: { art: 'sonst' };
	return {
		id: aktion ? aktion.termin.id : gruppe!.id,
		name: aktion ? aktion.termin.titel : gruppe!.name,
		get kinder() {
			return kinder();
		},
		get termine() {
			return aktion ? [aktion.termin] : demo.termine;
		},
		get abgesagt() {
			return demo.abgesagt;
		},
		get anwesenheit() {
			return demo.anwesenheit;
		},
		get abzeichen() {
			return demo.abzeichen;
		},
		get katalog() {
			return demo.abzeichenKatalog;
		},
		darf: {
			get abhaken() {
				return !glRechtFehlt('anwesenheit');
			},
			get vergeben() {
				return !glRechtFehlt('abzeichen');
			},
			get katalog() {
				return abzeichenKatalogPflegbar();
			},
			termine: true
		},
		speichert: false,
		foto(kindId) {
			const kind = kinder().find((k) => k.id === kindId);
			return kind && erkennungsFoto(kind, betrachter(), heute);
		},
		stammblatt: (kind) => resolve('/leitung/gruppe/[kind]', { kind }),
		umschalten: (termin, kind) => anwesenheitUmschalten(termin, kind, heute),
		setzen: async (termin, ids, da) => (da ? alleAnwesend : alleAbwesend)(termin, ids, heute),
		async vergeben(id, ids, datum) {
			const neu = ids.filter((k) => !hatAbzeichenAm(k, id, datum));
			abzeichenVergeben(id, ids, datum);
			return neu.filter((k) => hatAbzeichenAm(k, id, datum));
		},
		abnehmen: async (id, ids, datum) => ids.filter((k) => abzeichenEntfernen(k, id, datum)),
		traeger: abzeichenTraeger
	};
}
