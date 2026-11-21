import { beforeEach, describe, expect, it } from 'vitest';
import { dientBei, tagPlus, type Dienstwoche, type Vertretung } from '../minis/dienstwochen';
import {
	alleGottesdienste,
	alleMinis,
	alleMinisMitEhemaligen,
	ersatzVorschau,
	istMeinKind,
	istMeinMini,
	jetztLokal,
	kannNichtMelden,
	meldungZurueckziehen,
	uebernahmeAblehnen,
	uebernahmeZurueckziehen,
	vertretungBestaetigen,
	vertretungUebernehmen,
	zeitraumEintragen,
	zeitraumLoeschen
} from './minisAktionen.svelte';
import { naechsterDienst } from './minis';
import { demo, demoZuruecksetzen } from './zustand.svelte';

/*
 * Rework P9a (Spez. §3): Jede Minis-Aktion prüft selbst, wer sie ausführt
 * (P0/P0b). Familie Berger verwaltet Jonas, Sophie (Jugend) sich selbst.
 * Eigene Testwochen, damit die Tests nicht vom Start-Plan abhängen. „Jetzt“
 * ist die echte Uhrzeit am Demo-Stichtag (13.10.–12.12.): Der 11.10. ist
 * immer vergangen, ab dem 27.12. ist alles noch offen.
 */

const wochen: Dienstwoche[] = [
	{ id: 'dw-alt', beginn: '2026-10-11', minis: ['k-jonas', 'k-theo'], veroeffentlicht: true },
	{ id: 'dw-neu', beginn: '2026-12-27', minis: ['k-jonas', 'k-theo'], veroeffentlicht: true },
	{ id: 'dw-fremd', beginn: '2027-01-03', minis: ['k-sophie', 'k-marie'], veroeffentlicht: true },
	{ id: 'dw-entwurf', beginn: '2026-12-13', minis: ['k-jonas'], veroeffentlicht: false },
	{ id: 'dw-alle', beginn: '2026-12-20', minis: [], veroeffentlicht: true, alle: true }
];
const vertretungen: Vertretung[] = [
	{
		id: 'v-marie',
		dienstwocheId: 'dw-fremd',
		gottesdienstId: 'm-0103',
		von: 'k-marie',
		bestaetigt: false
	},
	{
		id: 'v-wartet',
		dienstwocheId: 'dw-fremd',
		gottesdienstId: 'm-0106',
		von: 'k-marie',
		uebernimmt: 'k-theo',
		bestaetigt: false
	},
	{
		id: 'v-fertig',
		dienstwocheId: 'dw-fremd',
		gottesdienstId: 'm-0103',
		von: 'k-sophie',
		uebernimmt: 'k-theo',
		bestaetigt: true
	}
];

const stand = () =>
	JSON.stringify({ w: demo.dienstwochen, v: demo.vertretungen, z: demo.zeitraeume });
const v = (id: string) => demo.vertretungen.find((x) => x.id === id);

const alsBerger = () => {
	demo.rolle = 'eltern';
	demo.hauptrolle = 'eltern';
	demo.kontoId = 'k-familie-berger';
};
const alsSophie = () => {
	demo.rolle = 'jugend';
	demo.hauptrolle = 'jugend';
	demo.kontoId = 'k-sophie';
};
const alsKatrinElternteil = () => {
	demo.hauptrolle = 'leitung';
	demo.rolle = 'eltern';
	demo.ichId = 'p-katrin';
	demo.kontoId = 'k-familie-huber';
};
const alsLeitung = (ichId = 'p-sarah') => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = ichId;
};

beforeEach(() => {
	demoZuruecksetzen();
	demo.dienstwochen = structuredClone(wochen);
	demo.vertretungen = structuredClone(vertretungen);
	demo.zeitraeume = [];
	alsBerger();
});

describe('„Ich kann nicht“ melden', () => {
	it('Berger meldet für Jonas, die Umkehr nimmt es zurück', () => {
		const umkehr = kannNichtMelden('dw-neu', 'm-1227', 'k-jonas');
		expect(umkehr).not.toBeNull();
		expect(demo.vertretungen.at(-1)).toMatchObject({
			dienstwocheId: 'dw-neu',
			gottesdienstId: 'm-1227',
			von: 'k-jonas',
			bestaetigt: false
		});
		expect(demo.vertretungen.at(-1)?.uebernimmt).toBeUndefined();
		umkehr!();
		expect(demo.vertretungen).toHaveLength(3);
	});

	it('je Gottesdienst nur eine Meldung, an einem anderen Tag geht es wieder', () => {
		kannNichtMelden('dw-neu', 'm-1227', 'k-jonas');
		expect(kannNichtMelden('dw-neu', 'm-1227', 'k-jonas')).toBeNull();
		expect(kannNichtMelden('dw-neu', 'm-0101', 'k-jonas')).not.toBeNull();
	});

	it('nie für ein fremdes Kind (Theo ist in derselben Woche)', () => {
		const vorher = stand();
		expect(kannNichtMelden('dw-neu', 'm-1227', 'k-theo')).toBeNull();
		expect(kannNichtMelden('dw-fremd', 'm-0103', 'k-sophie')).toBeNull();
		expect(stand()).toBe(vorher);
	});

	it('nur in der eigenen Woche und nur für Gottesdienste dieser Woche', () => {
		expect(kannNichtMelden('dw-fremd', 'm-0103', 'k-jonas')).toBeNull();
		expect(kannNichtMelden('dw-neu', 'm-0103', 'k-jonas')).toBeNull();
		expect(kannNichtMelden('dw-gibt-es-nicht', 'm-1227', 'k-jonas')).toBeNull();
	});

	it('nicht für vergangene Gottesdienste, unveröffentlichte Wochen oder Wochen für alle', () => {
		expect(kannNichtMelden('dw-alt', 'm-1011', 'k-jonas')).toBeNull();
		expect(kannNichtMelden('dw-entwurf', 'm-1213', 'k-jonas')).toBeNull();
		expect(kannNichtMelden('dw-alle', 'm-1224', 'k-jonas')).toBeNull();
		expect(demo.vertretungen).toHaveLength(3);
	});

	it('nicht für einen abgesagten Gottesdienst', () => {
		demo.abgesagt.push('m-1227');
		expect(kannNichtMelden('dw-neu', 'm-1227', 'k-jonas')).toBeNull();
	});

	it('Sophie meldet für sich selbst', () => {
		alsSophie();
		expect(kannNichtMelden('dw-fremd', 'm-0106', 'k-sophie')).not.toBeNull();
	});

	it('die Leitung und Katrin als Elternteil (ohne Mini-Kind) melden nicht', () => {
		for (const setzen of [() => alsLeitung(), () => alsLeitung('p-johanna'), alsKatrinElternteil]) {
			setzen();
			expect(kannNichtMelden('dw-neu', 'm-1227', 'k-jonas')).toBeNull();
		}
		expect(demo.vertretungen).toHaveLength(3);
	});
});

describe('Meldung zurückziehen', () => {
	it('die eigene, solange sie nicht bestätigt ist; die Umkehr stellt sie wieder hin', () => {
		kannNichtMelden('dw-neu', 'm-1227', 'k-jonas');
		const id = demo.vertretungen.at(-1)!.id;
		const vorher = stand();
		const umkehr = meldungZurueckziehen(id);
		expect(umkehr).not.toBeNull();
		expect(v(id)).toBeUndefined();
		umkehr!();
		expect(stand()).toBe(vorher);
	});

	it('nie eine fremde und nie eine bestätigte', () => {
		expect(meldungZurueckziehen('v-marie')).toBeNull();
		alsSophie();
		expect(meldungZurueckziehen('v-fertig')).toBeNull();
		expect(demo.vertretungen).toHaveLength(3);
	});
});

describe('Vertretung übernehmen', () => {
	it('Jonas übernimmt für Marie, die Umkehr nimmt es zurück', () => {
		const umkehr = vertretungUebernehmen('v-marie', 'k-jonas');
		expect(umkehr).not.toBeNull();
		expect(v('v-marie')?.uebernimmt).toBe('k-jonas');
		expect(v('v-marie')?.bestaetigt).toBe(false);
		umkehr!();
		expect(v('v-marie')?.uebernimmt).toBeUndefined();
	});

	it('nicht, wenn schon jemand übernommen hat oder es bestätigt ist', () => {
		expect(vertretungUebernehmen('v-wartet', 'k-jonas')).toBeNull();
		expect(vertretungUebernehmen('v-fertig', 'k-jonas')).toBeNull();
		expect(v('v-wartet')?.uebernimmt).toBe('k-theo');
	});

	it('nie für ein fremdes Kind und nie die Meldung eines eigenen Minis', () => {
		expect(vertretungUebernehmen('v-marie', 'k-theo')).toBeNull();
		alsSophie();
		kannNichtMelden('dw-fremd', 'm-0106', 'k-sophie');
		const eigene = demo.vertretungen.at(-1)!.id;
		expect(vertretungUebernehmen(eigene, 'k-sophie')).toBeNull();
	});

	it('nicht, wer an dem Tag verhindert ist oder bei dem Gottesdienst schon dient', () => {
		demo.zeitraeume.push({ id: 'z', miniId: 'k-jonas', von: '2027-01-03', bis: '2027-01-03' });
		expect(vertretungUebernehmen('v-marie', 'k-jonas')).toBeNull();
		// Theo meldet sich für den 27.12. ab, Jonas ist in derselben Woche eingeteilt.
		demo.vertretungen.push({
			id: 'v-theo',
			dienstwocheId: 'dw-neu',
			gottesdienstId: 'm-1227',
			von: 'k-theo',
			bestaetigt: false
		});
		expect(vertretungUebernehmen('v-theo', 'k-jonas')).toBeNull();
		// Sophie darf, sie ist nicht eingeteilt.
		alsSophie();
		expect(vertretungUebernehmen('v-theo', 'k-sophie')).not.toBeNull();
	});

	it('nicht für einen vergangenen Gottesdienst', () => {
		demo.vertretungen.push({
			id: 'v-alt',
			dienstwocheId: 'dw-alt',
			gottesdienstId: 'm-1011',
			von: 'k-theo',
			bestaetigt: false
		});
		alsSophie();
		expect(vertretungUebernehmen('v-alt', 'k-sophie')).toBeNull();
	});

	it('die Leitung übernimmt hier nichts', () => {
		alsLeitung();
		expect(vertretungUebernehmen('v-marie', 'k-jonas')).toBeNull();
		expect(v('v-marie')?.uebernimmt).toBeUndefined();
	});
});

describe('Übernahme zurückziehen', () => {
	it('die eigene, solange nicht bestätigt; die Umkehr stellt sie wieder her', () => {
		vertretungUebernehmen('v-marie', 'k-jonas');
		const umkehr = uebernahmeZurueckziehen('v-marie');
		expect(umkehr).not.toBeNull();
		expect(v('v-marie')?.uebernimmt).toBeUndefined();
		umkehr!();
		expect(v('v-marie')?.uebernimmt).toBe('k-jonas');
	});

	it('nie eine fremde und nie eine bestätigte', () => {
		expect(uebernahmeZurueckziehen('v-wartet')).toBeNull();
		expect(v('v-wartet')?.uebernimmt).toBe('k-theo');
		demo.kontoId = 'k-familie-ebner'; // Theos Familie
		expect(uebernahmeZurueckziehen('v-fertig')).toBeNull();
		expect(uebernahmeZurueckziehen('v-wartet')).not.toBeNull();
	});
});

describe('Bestätigen und Ablehnen nur durch die Minis-Verantwortlichen', () => {
	for (const [name, setzen] of [
		['Familie Berger', alsBerger],
		['Sophie (Jugend)', alsSophie],
		['Katrin als Elternteil', alsKatrinElternteil],
		['Katrin als GL ohne Minis-Recht', () => alsLeitung('p-katrin')],
		['unbekannte Person', () => alsLeitung('p-gibt-es-nicht')]
	] as const) {
		it(`${name}: ändert nichts`, () => {
			setzen();
			const vorher = stand();
			expect(vertretungBestaetigen('v-wartet')).toBeNull();
			expect(uebernahmeAblehnen('v-wartet')).toBeNull();
			expect(stand()).toBe(vorher);
		});
	}

	for (const id of ['p-sarah', 'p-markus', 'p-theresa', 'p-johanna'])
		it(`${id} bestätigt: ab dann dient die Vertretung`, () => {
			alsLeitung(id);
			const umkehr = vertretungBestaetigen('v-wartet');
			expect(umkehr).not.toBeNull();
			expect(v('v-wartet')?.bestaetigt).toBe(true);
			const woche = demo.dienstwochen.find((w) => w.id === 'dw-fremd')!;
			expect(dientBei(woche, 'm-0106', demo.vertretungen)).toEqual(['k-sophie', 'k-theo']);
			umkehr!();
			expect(v('v-wartet')?.bestaetigt).toBe(false);
		});

	it('nichts zu bestätigen ohne Übernahme oder wenn schon bestätigt', () => {
		alsLeitung();
		expect(vertretungBestaetigen('v-marie')).toBeNull();
		expect(vertretungBestaetigen('v-fertig')).toBeNull();
		expect(uebernahmeAblehnen('v-marie')).toBeNull();
		expect(uebernahmeAblehnen('v-fertig')).toBeNull();
		expect(v('v-fertig')?.uebernimmt).toBe('k-theo');
	});

	it('Ablehnen macht die Meldung wieder offen, die Umkehr stellt die Übernahme her', () => {
		alsLeitung();
		const umkehr = uebernahmeAblehnen('v-wartet');
		expect(umkehr).not.toBeNull();
		expect(v('v-wartet')?.uebernimmt).toBeUndefined();
		expect(v('v-wartet')?.bestaetigt).toBe(false);
		umkehr!();
		expect(v('v-wartet')?.uebernimmt).toBe('k-theo');
	});
});

describe('Zeiträume „kann nicht“', () => {
	it('ohne veröffentlichten Dienst entsteht keine Meldung; die Umkehr entfernt den Zeitraum', () => {
		const umkehr = zeitraumEintragen('k-jonas', '2026-12-28', '2026-12-30');
		expect(umkehr).not.toBeNull();
		expect(demo.zeitraeume).toMatchObject([
			{ miniId: 'k-jonas', von: '2026-12-28', bis: '2026-12-30' }
		]);
		expect(demo.vertretungen).toHaveLength(3);
		umkehr!();
		expect(demo.zeitraeume).toEqual([]);
	});

	it('trifft er einen Dienst, entsteht automatisch „braucht Ersatz“ (E-P9-5)', () => {
		expect(
			ersatzVorschau('k-jonas', '2026-12-27', '2027-01-01').map((x) => x.gottesdienstId)
		).toEqual(['m-1227', 'm-0101']);
		const umkehr = zeitraumEintragen('k-jonas', '2026-12-27', '2027-01-01');
		const neu = demo.vertretungen.filter((x) => x.automatisch);
		expect(neu.map((x) => [x.gottesdienstId, x.von])).toEqual([
			['m-1227', 'k-jonas'],
			['m-0101', 'k-jonas']
		]);
		// Eine davon übernimmt Sophie: Die Umkehr lässt diese stehen.
		alsSophie();
		vertretungUebernehmen(neu[0].id, 'k-sophie');
		alsBerger();
		umkehr!();
		expect(demo.zeitraeume).toEqual([]);
		expect(demo.vertretungen.filter((x) => x.automatisch).map((x) => x.uebernimmt)).toEqual([
			'k-sophie'
		]);
	});

	it('keine doppelte Ersatz-Meldung, wenn schon gemeldet', () => {
		kannNichtMelden('dw-neu', 'm-1227', 'k-jonas');
		zeitraumEintragen('k-jonas', '2026-12-27', '2026-12-27');
		expect(demo.vertretungen.filter((x) => x.von === 'k-jonas')).toHaveLength(1);
	});

	it('nur gültige Zeiträume (von ≤ bis, ganze Tage)', () => {
		expect(zeitraumEintragen('k-jonas', '2026-12-30', '2026-12-28')).toBeNull();
		expect(zeitraumEintragen('k-jonas', '', '2026-12-28')).toBeNull();
		expect(zeitraumEintragen('k-jonas', '28.12.2026', '2026-12-30')).toBeNull();
		expect(ersatzVorschau('k-jonas', '2027-01-01', '2026-12-27')).toEqual([]);
		expect(demo.zeitraeume).toEqual([]);
	});

	it('nie für ein fremdes Kind oder ein Kind, das kein Mini ist', () => {
		expect(zeitraumEintragen('k-sophie', '2026-12-28', '2026-12-30')).toBeNull();
		expect(zeitraumEintragen('k-lena', '2026-12-28', '2026-12-30')).toBeNull();
		alsKatrinElternteil();
		expect(zeitraumEintragen('k-jonas', '2026-12-28', '2026-12-30')).toBeNull();
		expect(demo.zeitraeume).toEqual([]);
	});

	it('die Minis-Verantwortlichen für jeden Mini, eine GL ohne Minis-Recht nicht', () => {
		alsLeitung('p-katrin');
		expect(zeitraumEintragen('k-marie', '2027-01-03', '2027-01-03')).toBeNull();
		alsLeitung('p-markus');
		expect(zeitraumEintragen('k-marie', '2027-01-03', '2027-01-03')).not.toBeNull();
		expect(demo.vertretungen.filter((x) => x.automatisch)).toHaveLength(0); // schon gemeldet
		expect(zeitraumEintragen('k-sophie', '2027-01-06', '2027-01-06')).not.toBeNull();
		expect(demo.vertretungen.filter((x) => x.automatisch).map((x) => x.von)).toEqual(['k-sophie']);
	});

	it('löschen: eigene ja, fremde nein; entstandene Meldungen bleiben, die Umkehr stellt ihn wieder hin', () => {
		zeitraumEintragen('k-jonas', '2026-12-27', '2026-12-27');
		const id = demo.zeitraeume[0].id;
		alsSophie();
		expect(zeitraumLoeschen(id)).toBeNull();
		alsBerger();
		const umkehr = zeitraumLoeschen(id);
		expect(umkehr).not.toBeNull();
		expect(demo.zeitraeume).toEqual([]);
		expect(demo.vertretungen.filter((x) => x.automatisch)).toHaveLength(1);
		umkehr!();
		expect(demo.zeitraeume.map((z) => z.id)).toEqual([id]);
		expect(zeitraumLoeschen('z-gibt-es-nicht')).toBeNull();
	});
});

describe('P9a-Fix W1: keine doppelte Übernahme, Bestätigen prüft nach', () => {
	it('wer beim selben Gottesdienst schon übernimmt, übernimmt keine zweite Vertretung', () => {
		demo.dienstwochen[2].minis.push('k-julia');
		demo.vertretungen.push({
			id: 'v-julia',
			dienstwocheId: 'dw-fremd',
			gottesdienstId: 'm-0103',
			von: 'k-julia',
			bestaetigt: false
		});
		expect(vertretungUebernehmen('v-marie', 'k-jonas')).not.toBeNull();
		expect(vertretungUebernehmen('v-julia', 'k-jonas')).toBeNull();
		expect(v('v-julia')?.uebernimmt).toBeUndefined();
	});

	it('wer sich beim selben Gottesdienst abgemeldet hat (auch bestätigt ersetzt), übernimmt dort nicht', () => {
		demo.vertretungen.push(
			{
				id: 'v-jonas',
				dienstwocheId: 'dw-neu',
				gottesdienstId: 'm-1227',
				von: 'k-jonas',
				uebernimmt: 'k-marie',
				bestaetigt: true
			},
			{
				id: 'v-theo',
				dienstwocheId: 'dw-neu',
				gottesdienstId: 'm-1227',
				von: 'k-theo',
				bestaetigt: false
			}
		);
		expect(vertretungUebernehmen('v-theo', 'k-jonas')).toBeNull();
	});

	it('Bestätigen nicht, wenn der Übernehmende an dem Tag verhindert ist', () => {
		alsLeitung();
		demo.zeitraeume.push({ id: 'z', miniId: 'k-theo', von: '2027-01-06', bis: '2027-01-06' });
		expect(vertretungBestaetigen('v-wartet')).toBeNull();
		expect(v('v-wartet')?.bestaetigt).toBe(false);
	});

	it('Bestätigen nicht, wenn der Übernehmende beim Gottesdienst schon anderweitig dient', () => {
		alsLeitung();
		demo.vertretungen.push({
			id: 'v-doppelt',
			dienstwocheId: 'dw-fremd',
			gottesdienstId: 'm-0106',
			von: 'k-sophie',
			uebernimmt: 'k-theo',
			bestaetigt: true
		});
		expect(vertretungBestaetigen('v-wartet')).toBeNull();
	});

	it('Bestätigen nicht für einen vergangenen Gottesdienst', () => {
		alsLeitung();
		demo.vertretungen.push({
			id: 'v-alt',
			dienstwocheId: 'dw-alt',
			gottesdienstId: 'm-1011',
			von: 'k-theo',
			uebernimmt: 'k-sophie',
			bestaetigt: false
		});
		expect(vertretungBestaetigen('v-alt')).toBeNull();
		expect(v('v-alt')?.bestaetigt).toBe(false);
	});
});

describe('Umkehren abgesichert', () => {
	it('die Umkehr von „Ich kann nicht“ lässt eine inzwischen übernommene Meldung stehen', () => {
		const umkehr = kannNichtMelden('dw-neu', 'm-1227', 'k-jonas')!;
		const id = demo.vertretungen.at(-1)!.id;
		alsSophie();
		expect(vertretungUebernehmen(id, 'k-sophie')).not.toBeNull();
		umkehr();
		expect(v(id)?.uebernimmt).toBe('k-sophie');
	});

	it('die Umkehr von „Zurückziehen“ legt keine doppelte Meldung an', () => {
		kannNichtMelden('dw-neu', 'm-1227', 'k-jonas');
		const id = demo.vertretungen.at(-1)!.id;
		const umkehr = meldungZurueckziehen(id)!;
		kannNichtMelden('dw-neu', 'm-1227', 'k-jonas');
		umkehr();
		expect(
			demo.vertretungen.filter((x) => x.von === 'k-jonas' && x.gottesdienstId === 'm-1227')
		).toHaveLength(1);
	});
});

describe('Kette: abmelden, übernehmen, bestätigen bzw. ablehnen (W3)', () => {
	const naechster = (id: string) =>
		naechsterDienst({
			wochen: demo.dienstwochen,
			gottesdienste: alleGottesdienste(),
			vertretungen: demo.vertretungen,
			miniIds: [id],
			jetzt: jetztLokal()
		})?.gottesdienst.id;
	const woche = () => demo.dienstwochen.find((w) => w.id === 'dw-neu')!;

	it('Berger meldet Jonas ab, Sophie übernimmt, Sarah bestätigt: dientBei und nächster Dienst stimmen', () => {
		expect(naechster('k-jonas')).toBe('m-1227');
		expect(kannNichtMelden('dw-neu', 'm-1227', 'k-jonas')).not.toBeNull();
		const id = demo.vertretungen.at(-1)!.id;
		alsSophie();
		expect(vertretungUebernehmen(id, 'k-sophie')).not.toBeNull();
		// Vor der Bestätigung ändert sich nichts.
		expect(dientBei(woche(), 'm-1227', demo.vertretungen)).toEqual(['k-jonas', 'k-theo']);
		alsLeitung();
		expect(vertretungBestaetigen(id)).not.toBeNull();
		expect(dientBei(woche(), 'm-1227', demo.vertretungen)).toEqual(['k-theo', 'k-sophie']);
		expect(naechster('k-jonas')).toBe('m-0101');
		expect(naechster('k-sophie')).toBe('m-1227');
	});

	it('Ablehnen öffnet die Abmeldung wieder, jemand anderes kann übernehmen', () => {
		kannNichtMelden('dw-neu', 'm-1227', 'k-jonas');
		const id = demo.vertretungen.at(-1)!.id;
		alsSophie();
		vertretungUebernehmen(id, 'k-sophie');
		alsLeitung();
		expect(uebernahmeAblehnen(id)).not.toBeNull();
		expect(v(id)).toMatchObject({ bestaetigt: false });
		expect(v(id)?.uebernimmt).toBeUndefined();
		expect(dientBei(woche(), 'm-1227', demo.vertretungen)).toEqual(['k-jonas', 'k-theo']);
		alsSophie();
		expect(vertretungUebernehmen(id, 'k-sophie')).not.toBeNull();
	});
});

describe('Geschwister Kofler (W3)', () => {
	const alsKofler = () => {
		demo.rolle = 'eltern';
		demo.hauptrolle = 'eltern';
		demo.kontoId = 'k-familie-kofler';
	};
	beforeEach(() => {
		demo.dienstwochen.push({
			id: 'dw-kofler',
			beginn: '2027-01-03',
			minis: ['k-valentin', 'k-magdalena', 'k-julia'],
			veroeffentlicht: true
		});
		alsKofler();
	});

	it('die Eltern melden für beide Kinder ab', () => {
		expect(kannNichtMelden('dw-kofler', 'm-0103', 'k-valentin')).not.toBeNull();
		expect(kannNichtMelden('dw-kofler', 'm-0103', 'k-magdalena')).not.toBeNull();
		expect(demo.vertretungen.filter((x) => x.dienstwocheId === 'dw-kofler')).toHaveLength(2);
	});

	it('ein Geschwister übernimmt nie die Meldung des anderen', () => {
		kannNichtMelden('dw-kofler', 'm-0103', 'k-valentin');
		const id = demo.vertretungen.at(-1)!.id;
		expect(vertretungUebernehmen(id, 'k-magdalena')).toBeNull();
		expect(v(id)?.uebernimmt).toBeUndefined();
	});

	it('Familie Berger meldet nicht für die Kofler-Kinder ab', () => {
		alsBerger();
		expect(kannNichtMelden('dw-kofler', 'm-0103', 'k-valentin')).toBeNull();
	});
});

describe('P9f2b §3.3: aktive Minis und Ehemalige', () => {
	const alsElias = () => {
		demo.rolle = 'jugend';
		demo.hauptrolle = 'jugend';
		demo.kontoId = 'k-elias';
	};
	const heute = () => jetztLokal().slice(0, 10);
	const ausgeschieden = (am: string) => {
		demo.minisMerkmale = {
			...demo.minisMerkmale,
			'k-elias': { obermini: true, ausgeschieden: { am, gemeldetVon: 'leitung' } }
		};
	};

	it('ab dem Tag fehlt Elias in den aktiven Minis, nicht in allen', () => {
		ausgeschieden(heute());
		expect(alleMinis().some((m) => m.id === 'k-elias')).toBe(false);
		expect(alleMinisMitEhemaligen().some((m) => m.id === 'k-elias')).toBe(true);
	});

	it('als Elias: eigenes Kind ja, aktiver eigener Mini nein', () => {
		alsElias();
		expect(istMeinMini('k-elias')).toBe(true);
		ausgeschieden(heute());
		expect(istMeinMini('k-elias')).toBe(false);
		expect(istMeinKind('k-elias')).toBe(true);
		expect(istMeinKind('k-jonas')).toBe(false);
	});

	it('mit dem Tag morgen ist Elias noch aktiv', () => {
		alsElias();
		ausgeschieden(tagPlus(heute(), 1));
		expect(istMeinMini('k-elias')).toBe(true);
		expect(alleMinis().some((m) => m.id === 'k-elias')).toBe(true);
	});

	it('in der Leitungsansicht ist nichts „mein“', () => {
		alsLeitung();
		expect(istMeinKind('k-elias')).toBe(false);
	});
});
