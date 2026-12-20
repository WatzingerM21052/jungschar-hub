/**
 * Unterkante des sichtbaren Bereichs für aufklappende Listen: Fenster bzw.
 * sichtbarer Ausschnitt (Bildschirmtastatur), am Handy zusätzlich bis zur
 * festen unteren Leiste (`data-untere-leiste`), die sonst Einträge verdeckt.
 */
export function sichtUnten(): number {
	const vv = globalThis.visualViewport;
	let unten = (vv?.offsetTop ?? 0) + (vv?.height ?? innerHeight);
	const leiste = document.querySelector('[data-untere-leiste]')?.getBoundingClientRect();
	if (leiste && leiste.height > 0) unten = Math.min(unten, leiste.top);
	return unten;
}

/** Oberkante des sichtbaren Bereichs: unter der festen Kopfleiste (`data-kopfleiste`). */
export function sichtOben(): number {
	let oben = globalThis.visualViewport?.offsetTop ?? 0;
	const kopf = document.querySelector('[data-kopfleiste]')?.getBoundingClientRect();
	if (kopf && kopf.height > 0 && kopf.bottom > oben) oben = kopf.bottom;
	return oben;
}
