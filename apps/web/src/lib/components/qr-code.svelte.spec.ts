import decodeQR from 'qr/decode.js';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { otpLink } from '#lib/testraum/konto.ts';
import QrCode from './QrCode.svelte';

/** Liest das gezeichnete Bild wie eine Kamera, nicht die Daten dahinter. */
async function ablesen(svg: SVGSVGElement): Promise<string> {
	const kopie = svg.cloneNode(true) as SVGSVGElement;
	kopie.setAttribute('width', '480');
	kopie.setAttribute('height', '480');
	const bild = new Image();
	bild.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(kopie))}`;
	await bild.decode();
	const flaeche = new OffscreenCanvas(480, 480).getContext('2d')!;
	flaeche.drawImage(bild, 0, 0, 480, 480);
	return decodeQR(flaeche.getImageData(0, 0, 480, 480));
}

describe('QR-Code', () => {
	it('zeigt genau den Link für die Code-App', async () => {
		for (const email of ['a@b.at', `${'lange.adresse.'.repeat(5)}@example.org`]) {
			const link = otpLink('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', email);
			const { container, unmount } = await render(QrCode, { text: link, name: 'Test' });
			expect(await ablesen(container.querySelector('svg')!)).toBe(link);
			await unmount();
		}
	});
});
