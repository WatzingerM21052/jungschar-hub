/** Grobe Bezeichnung für die Geräteliste, z. B. „Firefox auf Windows“. Mehr merkt sich der Server nicht. */
export function geraetAus(kennung: string | undefined): string {
	const k = kennung ?? '';
	const finde = (liste: [RegExp, string][]) => liste.find(([r]) => r.test(k))?.[1];
	const system = finde([
		[/iPhone/, 'iPhone'],
		[/iPad/, 'iPad'],
		[/Android/, 'Android'],
		[/Windows/, 'Windows'],
		[/CrOS/, 'Chromebook'],
		[/Macintosh/, 'Mac'],
		[/Linux/, 'Linux']
	]);
	const browser = finde([
		[/Edg/, 'Edge'],
		[/OPR|Opera/, 'Opera'],
		[/SamsungBrowser/, 'Samsung Internet'],
		[/Firefox|FxiOS/, 'Firefox'],
		[/Chrome|CriOS/, 'Chrome'],
		[/Safari/, 'Safari']
	]);
	return browser && system ? `${browser} auf ${system}` : (system ?? browser ?? '');
}
