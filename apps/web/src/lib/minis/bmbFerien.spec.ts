import { describe, expect, it } from 'vitest';
import { bmbFerienAdresse, bmbOoeFerien, ferienAbweichungen } from './bmbFerien';

/*
 * Ausschnitt der BMB-Seite ferientermine_26_27.html (abgerufen 28.11.2026),
 * mit Menü-Eintrag „Herbstferien“ davor und Leerzeichen als „&#xa0;“ wie
 * auf der echten Seite (die Ziffer darin schnitt anfangs die Länder ab).
 */
const SEITE = `<nav><a href="hf.html">Herbstferien</a></nav><main><h1>Schulferien in Österreich im Schuljahr 2026/2027</h1>
<table><tr><td>Herbstferien <sup>1)</sup></td><td>27. Oktober 2026 bis 31. Oktober 2026,&#xa0;alle Bundesländer&#xa0;</td></tr>
<tr><td>Weihnachtsferien</td><td>24. Dezember 2026 bis 6. Jänner 2027,&#xa0;alle Bundesländer</td></tr>
<tr><td>Semesterferien</td><td>1. Februar 2027&nbsp;bis 6. Februar 2027,&nbsp;Niederösterreich, Wien<br>8. Februar 2027 bis 13. Februar 2027,&nbsp;Burgenland, Kärnten<br>15. Februar 2027 bis 20. Februar 2027, Oberösterreich, Salzburg, Steiermark, Tirol, Vorarlberg</td></tr>
<tr><td>Osterferien <sup>1)</sup></td><td>20. März 2027 bis 29. März 2027,&nbsp;alle Bundesländer</td></tr>
<tr><td>Pfingstferien <sup>1)</sup></td><td>15. Mai 2027 bis 17. Mai 2027,&nbsp;alle Bundesländer</td></tr>
<tr><td>Sommerferien <sup>1)</sup></td><td>Hauptferien 3. Juli 2027 bis 5. September 2027,&nbsp;Burgenland, Niederösterreich, Wien<br>10. Juli 2027 bis 12. September 2027, Kärnten, Oberösterreich, Salzburg, Steiermark, Tirol, Vorarlberg</td></tr></table></main>`;

describe('BMB-Abgleich der OÖ-Ferien (User-Idee 28.11.)', () => {
	it('Adresse je Schuljahr: nur die Jahreszahl ändert sich', () => {
		expect(bmbFerienAdresse(2026)).toBe(
			'https://www.bmb.gv.at/Themen/schule/schulpraxis/termine/ferientermine_26_27.html'
		);
		expect(bmbFerienAdresse(2027)).toMatch(/ferientermine_27_28\.html$/);
	});

	it('liest die Termine für Oberösterreich, nicht die anderer Länder', () => {
		expect(bmbOoeFerien(SEITE)).toEqual({
			herbst: ['2026-10-27', '2026-10-31'],
			weihnachten: ['2026-12-24', '2027-01-06'],
			semester: ['2027-02-15', '2027-02-20'],
			ostern: ['2027-03-20', '2027-03-29'],
			pfingsten: ['2027-05-15', '2027-05-17'],
			sommer: ['2027-07-10', '2027-09-12']
		});
	});

	it('Rechnung und BMB stimmen für 2026/27 überein, Abweichungen werden benannt', () => {
		expect(ferienAbweichungen(2026, SEITE)).toEqual([]);
		const anders = SEITE.replace('15. Mai 2027 bis 17. Mai 2027', '15. Mai 2027 bis 18. Mai 2027');
		expect(ferienAbweichungen(2026, anders)).toEqual([
			'Pfingstferien: BMB 2027-05-15 bis 2027-05-18, berechnet 2027-05-15 bis 2027-05-17'
		]);
		expect(ferienAbweichungen(2026, '<p>Seite umgebaut</p>')).toHaveLength(6);
	});
});
