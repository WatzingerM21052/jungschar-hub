/**
 * Eine Datei im Browser herunterladen (Testversion: es geht nichts hinaus).
 * Die Objekt-URL wird erst etwas später freigegeben: Sofort nach dem Klick
 * kann manch ein Browser den Download sonst noch abbrechen.
 */
export function herunterladen(daten: Blob, dateiname: string): void {
	const url = URL.createObjectURL(daten);
	const a = document.createElement('a');
	a.href = url;
	a.download = dateiname;
	a.rel = 'noopener';
	a.style.display = 'none';
	document.body.append(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}
