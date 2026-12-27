import { describe, expect, it } from 'vitest';
import { KANTE_MAX, jpegPutzen } from '../src/jpeg';
import { jpeg, segment } from './testbild';

const text = (b: Uint8Array | null) => new TextDecoder('latin1').decode(b ?? new Uint8Array());

describe('jpegPutzen', () => {
	it('entfernt Ort, Kamera und Kommentare, das Bild selbst bleibt gleich', () => {
		const roh = jpeg({
			zusatz: [segment(0xe1, 'Exif GPS 48.2'), segment(0xed, 'IPTC Name'), segment(0xfe, 'Notiz')]
		});
		expect(text(roh)).toContain('GPS');
		expect(jpegPutzen(roh)).toEqual(jpeg());
	});
	it('behält das Farbprofil', () => {
		const mit = jpeg({ zusatz: [segment(0xe2, 'ICC_PROFILE')] });
		expect(jpegPutzen(mit)).toEqual(mit);
	});
	it('lehnt anderes, Kaputtes und Riesiges ab', () => {
		const gut = jpeg();
		for (const [name, datei] of Object.entries({
			leer: new Uint8Array(),
			html: new TextEncoder().encode('<html><script>1</script></html>'),
			png: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]),
			abgeschnitten: gut.subarray(0, gut.length - 2),
			nurEnden: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]),
			ohneMasse: new Uint8Array([0xff, 0xd8, ...segment(0xda, 'x'), 1, 0xff, 0xd9]),
			falscheLaenge: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0xff, 0xff, 1, 0xff, 0xd9]),
			riesig: jpeg({ breite: KANTE_MAX + 1 }),
			ohneHoehe: jpeg({ hoehe: 0 })
		}))
			expect(jpegPutzen(datei), name).toBeNull();
	});
});
