import { describe, expect, it } from 'vitest';
import { fotoVerkleinern } from './fotoVerkleinern';

/*
 * D5 (Spez. §1): Verkleinern im Browser. Das Testbild wird hier mit einem
 * Canvas erzeugt, es gibt keine Bilddatei im Repo.
 */
async function testbild(breite: number, hoehe: number, typ = 'image/png'): Promise<Blob> {
	const canvas = document.createElement('canvas');
	canvas.width = breite;
	canvas.height = hoehe;
	const ctx = canvas.getContext('2d')!;
	ctx.fillStyle = 'teal';
	ctx.fillRect(0, 0, breite, hoehe);
	ctx.fillStyle = 'orange';
	ctx.fillRect(breite / 4, hoehe / 4, breite / 2, hoehe / 2);
	return new Promise((fertig) => canvas.toBlob((b) => fertig(b!), typ));
}

async function masse(bild: string): Promise<[number, number]> {
	const img = new Image();
	img.src = bild;
	await img.decode();
	return [img.naturalWidth, img.naturalHeight];
}

describe('fotoVerkleinern', () => {
	it('großes Querformat: quadratisches JPEG mit 256 × 256', async () => {
		const ergebnis = await fotoVerkleinern(await testbild(900, 500));
		expect('bild' in ergebnis).toBe(true);
		if (!('bild' in ergebnis)) return;
		expect(ergebnis.bild.startsWith('data:image/jpeg;base64,')).toBe(true);
		expect(await masse(ergebnis.bild)).toEqual([256, 256]);
	});

	it('kleines Bild wird nur quadratisch, nicht größer', async () => {
		const ergebnis = await fotoVerkleinern(await testbild(120, 90));
		if (!('bild' in ergebnis)) throw new Error('kein Bild');
		expect(await masse(ergebnis.bild)).toEqual([90, 90]);
	});

	it('keine Bilddatei oder kaputtes Bild: Fehler statt Foto', async () => {
		expect(await fotoVerkleinern(new Blob(['hallo'], { type: 'text/plain' }))).toEqual({
			fehler: 'kein-bild'
		});
		expect(await fotoVerkleinern(new Blob(['kein bild'], { type: 'image/png' }))).toEqual({
			fehler: 'nicht-lesbar'
		});
	});
});
