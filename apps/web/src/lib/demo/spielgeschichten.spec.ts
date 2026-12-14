import { describe, expect, it } from 'vitest';
import { ANLAESSE } from './gruppenstunden';
import {
	NACHT_CHECKLISTE,
	aufbauPruefen,
	filterSpielgeschichten,
	leitungNoetig,
	passFelder,
	sgAchtungListe,
	sgMaterialListe,
	sgSpielePruefen,
	sollDauer,
	sortiereSpielgeschichten,
	spielgeschichtenMitSpiel,
	startSpielgeschichten as alle,
	stationen,
	type PostenSpiel,
	type Reise
} from './spielgeschichten';
import { spiele } from './spiele';

const reise = () => structuredClone(alle.find((g) => g.art === 'reise')!) as Reise;
const posten = () =>
	structuredClone(alle.find((g) => g.art === 'posten' && g.abends)!) as PostenSpiel;

describe('Spielgeschichten: mitgelieferte Daten (Block B, 13.12.)', () => {
	it('beide Formen, eindeutige IDs und Titel, kurze Sätze', () => {
		// Mindestmengen (Block B): genug Auswahl für Gruppenstunde, Lager und Nacht.
		expect(alle.filter((g) => g.art === 'reise').length).toBeGreaterThanOrEqual(8);
		expect(alle.filter((g) => g.art === 'posten').length).toBeGreaterThanOrEqual(4);
		expect(alle.filter((g) => g.abends).length).toBeGreaterThanOrEqual(2);
		expect(alle.some((g) => g.ort === 'draussen' && g.art === 'reise')).toBe(true);
		expect(alle.some((g) => g.anlass.startsWith('advent'))).toBe(true);
		expect(new Set(alle.map((g) => g.id)).size).toBe(alle.length);
		expect(new Set(alle.map((g) => g.titel)).size).toBe(alle.length);
		const anlaesse = new Set<string>(ANLAESSE.map((a) => a.id));
		for (const g of alle) {
			expect(g.titel.length, g.id).toBeLessThanOrEqual(40);
			expect(g.kurz.length, g.id).toBeLessThanOrEqual(90);
			expect(anlaesse.has(g.anlass), g.id).toBe(true);
			expect(
				g.rollen.some((r) => r.wer === 'leitung'),
				g.id
			).toBe(true);
			expect(passFelder(g).length, g.id).toBeGreaterThan(1);
		}
	});

	it('jeder Aufbau stimmt: Dauer, Leitende, Rollen, Bringen hat eine Quelle, Nacht-Regeln', () => {
		for (const g of alle) expect(aufbauPruefen(g), g.id).toEqual([]);
	});

	it('jedes verknüpfte Spiel passt (Alter, Ort, Dunkelheit, Minuten)', () => {
		for (const g of alle) expect(sgSpielePruefen(g, spiele), g.id).toEqual([]);
	});

	it('eigenes Material und eigene Hinweise wiederholen nichts aus den Spielen', () => {
		for (const g of alle) {
			const doppelt = [...sgMaterialListe(g, spiele), ...sgAchtungListe(g, spiele)]
				.filter((p) => p.eigen && p.spiele.length > 0)
				.map((p) => p.text);
			expect(doppelt, g.id).toEqual([]);
		}
	});

	it('Nacht-Checkliste ist da und betrifft Gruppen, Licht, Alternative, gutes Ende', () => {
		const text = NACHT_CHECKLISTE.join(' ');
		for (const wort of ['Gruppen', 'Taschenlampe', 'Lichtstation', 'Alternative', 'Mutproben'])
			expect(text).toContain(wort);
	});
});

describe('Spielgeschichten: Aufbau prüfen', () => {
	it('Reise: Dauer ist die Summe aller Stationen', () => {
		const g = reise();
		expect(sollDauer(g)).toBe(stationen(g).reduce((s, p) => s + p.minuten, 0));
		g.dauer += 5;
		expect(aufbauPruefen(g)).toEqual([expect.stringContaining('Dauer')]);
	});

	it('Posten: Dauer ist Einstieg + Spielzeit + Abschluss, nicht die Summe der Posten', () => {
		const g = posten();
		expect(sollDauer(g)).toBe(g.einstieg.minuten + g.spielzeit + g.abschluss.minuten);
	});

	it('zu wenig Leitende, unbekannte Rolle, unbekannte Überleitung', () => {
		const g = posten();
		g.leitung = leitungNoetig(g) - 1;
		g.posten[0].rolle = 'Niemand';
		g.einstieg.ueberleitung = [{ rolle: 'Geist', stichworte: 'Buh' }];
		const b = aufbauPruefen(g).join(' | ');
		expect(b).toContain('Leitende');
		expect(b).toContain('Rolle „Niemand“ fehlt');
		expect(b).toContain('unbekannter Rolle „Geist“');
	});

	it('Bringen ohne Quelle: Zentrale gibt es nicht, nichts versteckt, Posten fehlt', () => {
		const g = posten();
		g.posten[0].bringen = { was: 'Zauberstab', von: 'zentrale' };
		g.posten[1].bringen = { was: 'Zauberstab', von: 'gelaende' };
		g.posten[2].bringen = { was: 'Zauberstab', von: 'gibts-nicht' };
		const b = aufbauPruefen(g);
		expect(b.filter((x) => x.includes('bekommt man nirgends'))).toHaveLength(2);
		expect(b.some((x) => x.includes('„gibts-nicht“ gibt es nicht'))).toBe(true);
	});

	it('Nacht: Alternative, Lichtstation, gutes Ende und Taschenlampen sind Pflicht', () => {
		const g = posten();
		delete g.alternative;
		delete g.lichtstation;
		delete g.happyEnd;
		g.material = g.material.filter((m) => !m.toLowerCase().includes('taschenlampe'));
		const b = aufbauPruefen(g).join(' | ');
		for (const t of ['Alternative', 'Lichtstation', 'gute Ende', 'Taschenlampen'])
			expect(b).toContain(t);
	});

	it('nur ein Posten kommt als letzter, erstNach muss existieren', () => {
		const g = posten();
		g.posten[0].erstNach = 'alle';
		g.posten[1].erstNach = ['gibts-nicht'];
		const b = aufbauPruefen(g).join(' | ');
		expect(b).toContain('Nur ein Posten');
		expect(b).toContain('erstNach „gibts-nicht“');
	});
});

describe('Spielgeschichten: Suchen, Filtern, Spiele', () => {
	it('filtert nach Art, Ort, Alter, Leitende und sucht in Rollen', () => {
		expect(filterSpielgeschichten(alle, { art: 'posten' }).every((g) => g.art === 'posten')).toBe(
			true
		);
		expect(filterSpielgeschichten(alle, { ort: 'drinnen' }).some((g) => g.ort === 'draussen')).toBe(
			false
		);
		const r = posten();
		expect(filterSpielgeschichten(alle, { leitung: r.leitung - 1 }).map((g) => g.id)).not.toContain(
			r.id
		);
		expect(filterSpielgeschichten(alle, { alter: r.alterVon - 1 }).map((g) => g.id)).not.toContain(
			r.id
		);
		expect(
			filterSpielgeschichten(alle, { suche: r.rollen[1].name.toUpperCase() }).map((g) => g.id)
		).toContain(r.id);
	});

	it('sortiert im Jahreslauf und findet Spielgeschichten zu einem Spiel', () => {
		const stelle = (a: string) => ANLAESSE.findIndex((x) => x.id === a);
		const s = sortiereSpielgeschichten(alle);
		for (let i = 1; i < s.length; i++)
			expect(stelle(s[i - 1].anlass)).toBeLessThanOrEqual(stelle(s[i].anlass));
		const g = reise();
		const spiel = g.kapitel.find((k) => k.spiele?.length)!.spiele![0];
		expect(spielgeschichtenMitSpiel(alle, spiel).map((x) => x.id)).toContain(g.id);
	});
});

describe('Spielgeschichte speichern, kopieren, löschen', () => {
	it('Dauer wird gerechnet, leere Zeilen fallen weg, Kopie und Löschen mit Rückgängig', async () => {
		const z = await import('./zustand.svelte');
		z.demoZuruecksetzen();
		z.demo.rolle = 'eltern';
		const { id: _id, ...daten } = reise();
		void _id;
		expect(z.spielgeschichteSpeichern(daten)).toBeNull();
		z.demo.rolle = 'leitung';
		const id = z.spielgeschichteSpeichern({
			...daten,
			titel: ' Neue Reise ',
			dauer: 1,
			material: ['Kerze', ' ', 'Kerze'],
			varianten: ['']
		})!;
		const neu = z.demo.spielgeschichten.find((x) => x.id === id)!;
		expect(neu.titel).toBe('Neue Reise');
		expect(neu.dauer).toBe(sollDauer(neu));
		expect(neu.material).toEqual(['Kerze']);
		expect(neu.varianten).toBeUndefined();
		expect(neu.angelegt).toBeTruthy();

		const kopie = z.spielgeschichteKopieren(id)!;
		expect(z.demo.spielgeschichten.find((x) => x.id === kopie)!.titel).toBe('Neue Reise (Kopie)');
		const anzahl = z.demo.spielgeschichten.length;
		const zurueck = z.spielgeschichteLoeschen(kopie)!;
		expect(z.demo.spielgeschichten).toHaveLength(anzahl - 1);
		zurueck();
		expect(z.demo.spielgeschichten).toHaveLength(anzahl);
		// Lädt den ganzen Demo-Zustand nach; unter Volllast dauert das länger als 5 s.
	}, 20_000);
});
