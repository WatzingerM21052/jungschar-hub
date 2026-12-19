/*
 * Text eines PDFs zu Zeilen ordnen (Block E2b). pdf.js liefert Textstücke mit
 * Position (`transform[4]` = x, `transform[5]` = y, y wächst nach oben).
 * Stücke mit fast gleicher Höhe bilden eine Zeile, von links nach rechts;
 * die Zeilen von oben nach unten. Rein, darum ohne pdf.js testbar.
 */
export type TextStueck = {
	str: string;
	transform: number[];
	width?: number;
	height?: number;
	hasEOL?: boolean;
};

export function zeilenAusStuecken(stuecke: readonly TextStueck[]): string[] {
	const da = stuecke.filter(
		(s) => typeof s.str === 'string' && s.str.trim() && s.transform?.length >= 6
	);
	const zeilen: { y: number; h: number; teile: { x: number; ende: number; str: string }[] }[] = [];
	for (const s of da) {
		const x = s.transform[4];
		const y = s.transform[5];
		const h = Math.abs(s.height || s.transform[3] || 10);
		const breite = s.width && s.width > 0 ? s.width : s.str.length * h * 0.45;
		const z = zeilen.find((z) => Math.abs(z.y - y) <= Math.max(2, Math.min(z.h, h) * 0.5));
		if (z) z.teile.push({ x, ende: x + breite, str: s.str });
		else zeilen.push({ y, h, teile: [{ x, ende: x + breite, str: s.str }] });
	}
	return zeilen
		.sort((a, b) => b.y - a.y)
		.map((z) => {
			const teile = z.teile.sort((a, b) => a.x - b.x);
			let text = '';
			let ende = -Infinity;
			for (const t of teile) {
				// Lücke zwischen zwei Stücken: Leerzeichen, außer es ist schon eins da.
				const luecke = text && t.x - ende > z.h * 0.15 && !/\s$/.test(text) && !/^\s/.test(t.str);
				text += (luecke ? ' ' : '') + t.str;
				ende = Math.max(ende, t.ende);
			}
			return text.replace(/\s+/g, ' ').trim();
		})
		.filter(Boolean);
}
