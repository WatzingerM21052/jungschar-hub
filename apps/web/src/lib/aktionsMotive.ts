/** Titelbilder für Aktionen und Alben. Eigene Datei, weil auch der Server die Liste prüft. */
export const aktionsMotive = [
	{ id: 'wandern', name: 'Wandern', datei: 'aktionen/aktion' },
	{ id: 'tierpark', name: 'Tierpark', datei: 'aktionen/herbstausflug' },
	{ id: 'baden', name: 'Badetag', datei: 'alben/album' },
	{ id: 'zeltlager', name: 'Zeltlager', datei: 'aktionen/lager-2027' },
	{ id: 'lagerfeuer', name: 'Lagerfeuer', datei: 'alben/lager-2026' },
	{ id: 'fest', name: 'Fest', datei: 'alben/start' },
	{ id: 'erntedank', name: 'Erntedank', datei: 'alben/erntedank' },
	{ id: 'sternsingen', name: 'Sternsingen', datei: 'aktionen/sternsingen-2027' }
] as const;
export type AktionsMotiv = (typeof aktionsMotive)[number]['id'];
