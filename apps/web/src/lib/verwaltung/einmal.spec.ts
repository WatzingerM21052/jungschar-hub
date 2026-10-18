import { beforeEach, describe, expect, it } from 'vitest';
import { demo, demoZuruecksetzen, notfallkarteOeffnen } from '../demo/zustand.svelte';
import { einmalProBesuch } from './einmal';

const notfallEintraege = () =>
	demo.protokoll.filter((e) => e.aktion === 'notfallkarte-geoeffnet').length;

describe('einmalProBesuch', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Notfallkarte öffnen, schließen, wieder öffnen: genau ein Eintrag', () => {
		const einmal = einmalProBesuch();
		// So ruft die Seite es auf, sobald der Inhalt der Notfallkarte erscheint.
		const gezeigt = () => einmal('k-ben:notfall', () => notfallkarteOeffnen('k-ben'));

		gezeigt(); // aufklappen
		// zuklappen: der Inhalt verschwindet, es wird nichts aufgerufen
		gezeigt(); // wieder aufklappen
		gezeigt(); // Sprungmarke „Notfall“
		expect(notfallEintraege()).toBe(1);
	});

	it('getrennte Schlüssel und ein neuer Besuch protokollieren wieder', () => {
		const ersterBesuch = einmalProBesuch();
		ersterBesuch('k-ben:notfall', () => notfallkarteOeffnen('k-ben'));
		ersterBesuch('k-clara:notfall', () => notfallkarteOeffnen('k-clara'));
		expect(notfallEintraege()).toBe(2);

		const zweiterBesuch = einmalProBesuch();
		zweiterBesuch('k-ben:notfall', () => notfallkarteOeffnen('k-ben'));
		expect(notfallEintraege()).toBe(3);
	});
});
