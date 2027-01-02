/**
 * Icon-Satz des Jungschar-Hubs (Rework P1): Strich 2, `viewBox` 24, runde Enden.
 *
 * Die Formen stammen aus Lucide (lucide-static 1.70.0, ISC-Lizenz, einige aus
 * Feather, MIT). Lizenzhinweis: docs/quellen/README.md, „Verwendete Marken und
 * Grafiken“. Nur eigene, statische Daten, kein npm-Paket. Eigene Sonderfälle im
 * gleichen Stil: das Zelt mit Wimpel (`aktionen`) und das Minis-Kreuz (`minis`).
 *
 * Ein Icon besteht aus mehreren Teilen: Ein Text ist ein `<path d>`, Objekte
 * stehen für `<circle>`, `<rect>` und `<line>`.
 */
export type IconTeil =
	| string
	| { kreis: { cx: number; cy: number; r: number; fill?: 'currentColor' } }
	| { rechteck: { x: number; y: number; width: number; height: number; rx?: number } }
	| { linie: { x1: number; y1: number; x2: number; y2: number } };

const stern: IconTeil[] = [
	'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z'
];
const kalender: IconTeil[] = [
	'M8 2v3',
	'M16 2v3',
	{ rechteck: { x: 3, y: 3, width: 18, height: 18, rx: 2 } },
	'M3 9h18'
];

export const icons = {
	cloud: ['M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z'],
	play: ['M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z'],
	'cloud-off': [
		'm2 2 20 20',
		'M5.782 5.782A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.307-.193',
		'M21.532 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7.008 7.008 0 0 0 10 5.07'
	],
	/* Navigation (Namen bleiben, damit `lib/navigation.ts` unverändert passt) */
	start: [
		// Lucide „house“
		'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8',
		'M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'
	],
	kalender,
	// Zelt mit Boden, offenem Eingang und Wimpel (Design-Runde D1), nie wie ein Warndreieck.
	aktionen: ['M2 20h20M4 20l8-12 8 12M9.5 20l2.5-5.5 2.5 5.5M12 8V3l4 1.5-4 1.5'],
	minis: ['M12 3v18M7 8h10'],
	// Lucide „menu“
	mehr: ['M4 5h16', 'M4 12h16', 'M4 19h16'],
	// Lucide „compass“: Aktivitäten (Rework P2)
	aktivitaeten: [
		{ kreis: { cx: 12, cy: 12, r: 10 } },
		'm16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z'
	],
	spiele: [
		// Lucide „gamepad-2“
		{ linie: { x1: 6, y1: 11, x2: 10, y2: 11 } },
		{ linie: { x1: 8, y1: 9, x2: 8, y2: 13 } },
		{ linie: { x1: 15, y1: 12, x2: 15.01, y2: 12 } },
		{ linie: { x1: 18, y1: 10, x2: 18.01, y2: 10 } },
		'M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z'
	],
	fundbuero: [
		// Lucide „shopping-bag“
		'M16 10a4 4 0 0 1-8 0',
		'M3.103 6.034h17.794',
		'M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z'
	],
	galerie: [
		// Lucide „image“
		{ rechteck: { x: 3, y: 3, width: 18, height: 18, rx: 2 } },
		{ kreis: { cx: 9, cy: 9, r: 2 } },
		'm21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'
	],
	hilfe: [
		// Lucide „heart“
		'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5'
	],
	leitung: [
		// Lucide „clipboard-check“
		{ rechteck: { x: 8, y: 2, width: 8, height: 4, rx: 1 } },
		'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2',
		'm9 14 2 2 4-4'
	],
	minisplan: [
		// Lucide „calendar-range“
		{ rechteck: { x: 3, y: 3, width: 18, height: 18, rx: 2 } },
		'M16 2v3',
		'M3 9h18',
		'M8 2v3',
		'M17 13h-6',
		'M13 17H7',
		'M7 13h.01',
		'M17 17h.01'
	],
	gruppen: [
		// Lucide „users“
		'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
		'M16 3.128a4 4 0 0 1 0 7.744',
		'M22 21v-2a4 4 0 0 0-3-3.87',
		{ kreis: { cx: 9, cy: 7, r: 4 } }
	],
	// Lucide „star“
	abzeichen: stern,
	info: [
		// Lucide „message-square-text“
		'M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z',
		'M7 11h10',
		'M7 15h6',
		'M7 7h8'
	],
	person: [
		// Lucide „user-round“
		{ kreis: { cx: 12, cy: 8, r: 5 } },
		'M20 21a8 8 0 0 0-16 0'
	],
	// Lucide „smile“: „Meine Kinder“ (Rework P3, Fix-Runde 3, I-Katrin), eigenes Icon statt `users-round`
	smile: [
		{ kreis: { cx: 12, cy: 12, r: 10 } },
		'M8 14s1.5 2 4 2 4-2 4-2',
		{ linie: { x1: 9, y1: 9, x2: 9.01, y2: 9 } },
		{ linie: { x1: 15, y1: 9, x2: 15.01, y2: 9 } }
	],
	einstellungen: [
		// Lucide „settings“
		'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915',
		{ kreis: { cx: 12, cy: 12, r: 3 } }
	],
	/* Profilmenü (Rework P4): je Punkt ein eigenes Icon */
	// Lucide „user“ (nicht `person`, das ist „Mein Bereich“)
	user: ['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', { kreis: { cx: 12, cy: 7, r: 4 } }],
	// Lucide „user-check“: „Wer war da?“ und die Suche „Wann ist … dran?“ (P9f1)
	'user-check': [
		'm16 11 2 2 4-4',
		'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
		{ kreis: { cx: 9, cy: 7, r: 4 } }
	],
	// Lucide „arrow-up“, „arrow-down“, „equal“: Gerechtigkeit im Reiter „Minis“ (P9f1)
	'arrow-up': ['m5 12 7-7 7 7', 'M12 19V5'],
	'arrow-down': ['M12 5v14', 'm19 12-7 7-7-7'],
	// Lucide „grip-vertical“: Griff zum Ziehen in Listen (E2c, Rezept-Editor)
	'grip-vertical': [
		{ kreis: { cx: 9, cy: 12, r: 1 } },
		{ kreis: { cx: 9, cy: 5, r: 1 } },
		{ kreis: { cx: 9, cy: 19, r: 1 } },
		{ kreis: { cx: 15, cy: 12, r: 1 } },
		{ kreis: { cx: 15, cy: 5, r: 1 } },
		{ kreis: { cx: 15, cy: 19, r: 1 } }
	],
	// Lucide „map-pin“: Ort auf den Aktionskarten (Wunschliste 30.11.)
	'map-pin': [
		'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0',
		{ kreis: { cx: 12, cy: 10, r: 3 } }
	],
	// Lucide „arrow-up-down“: Spielesammlung sortieren (User 30.11.)
	'arrow-up-down': ['m21 16-4 4-4-4', 'M17 20V4', 'm3 8 4-4 4 4', 'M7 4v16'],
	equal: [{ linie: { x1: 5, y1: 9, x2: 19, y2: 9 } }, { linie: { x1: 5, y1: 15, x2: 19, y2: 15 } }],
	// Lucide „book-open“: Anleitung
	'book-open': [
		'M12 7v14',
		'M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z'
	],
	// Lucide „arrow-left-right“: Ansicht wechseln (Testversion)
	'arrow-left-right': ['M8 3 4 7l4 4', 'M4 7h16', 'm16 21 4-4-4-4', 'M20 17H4'],
	// Lucide „log-out“: Ausloggen
	'log-out': ['m16 17 5-5-5-5', 'M21 12H9', 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'],
	/* Kategorien der PC-Seitenleiste (Rework P3) */
	entdecken: [
		// Lucide „map“ (Aktivitäten ist schon der Kompass)
		'M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z',
		'M15 5.764v15',
		'M9 3.236v15'
	],
	organisation: [
		// Lucide „briefcase“
		'M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16',
		{ rechteck: { x: 2, y: 6, width: 20, height: 14, rx: 2 } }
	],

	/* Bedienung: Pfeile, Haken, Menü, Schließen */
	'chevron-right': ['m9 18 6-6-6-6'],
	'chevron-left': ['m15 18-6-6 6-6'],
	'chevron-down': ['m6 9 6 6 6-6'],
	'chevron-up': ['m18 15-6-6-6 6'],
	/* Eigene Icons je Navigationspunkt (Rework P3, Fix-Runde 1): keine Dopplung in der Icon-Leiste */
	'clipboard-list': [
		{ rechteck: { x: 8, y: 2, width: 8, height: 4, rx: 1 } },
		'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2',
		'M12 11h4',
		'M12 16h4',
		'M8 11h.01',
		'M8 16h.01'
	],
	'chef-hat': [
		'M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z',
		'M6 17h12'
	],
	'folder-cog': [
		'M10.3 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.98a2 2 0 0 1 1.69.9l.66 1.2A2 2 0 0 0 12 6h8a2 2 0 0 1 2 2v3.3',
		{ kreis: { cx: 18, cy: 18, r: 3 } },
		'm21.7 19.4-.9-.3',
		'm15.2 16.9-.9-.4',
		'm16.6 21.7.3-.9',
		'm19.1 15.2.4-.9',
		'm19.6 21.7-.4-.9',
		'm16.9 15.2-.4-.9',
		'm21.7 16.6-.9.4',
		'm15.2 19.1-.9.4'
	],
	'circle-user': [
		{ kreis: { cx: 12, cy: 12, r: 10 } },
		{ kreis: { cx: 12, cy: 10, r: 3 } },
		'M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662'
	],
	/* PC-Seitenleiste (Rework P3): « und » sowie der Knopf „Navigation“ */
	'chevrons-left': ['m11 17-5-5 5-5', 'm18 17-5-5 5-5'],
	'chevrons-right': ['m6 17 5-5-5-5', 'm13 17 5-5-5-5'],
	'panel-left': [{ rechteck: { x: 3, y: 3, width: 18, height: 18, rx: 2 } }, 'M9 3v18'],
	'external-link': [
		'M15 3h6v6',
		'M10 14 21 3',
		'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'
	],
	'arrow-left': ['m12 19-7-7 7-7', 'M19 12H5'],
	'arrow-right': ['m12 5 7 7-7 7', 'M5 12h14'],
	check: ['M20 6 9 17l-5-5'],
	ellipsis: [
		{ kreis: { cx: 12, cy: 12, r: 1 } },
		{ kreis: { cx: 19, cy: 12, r: 1 } },
		{ kreis: { cx: 5, cy: 12, r: 1 } }
	],
	x: ['M18 6 6 18', 'm6 6 12 12'],
	trash: [
		'M3 6h18',
		'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6',
		'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
		'M10 11v6',
		'M14 11v6'
	],
	/* PWA (Rework P9e2): Lucide „wifi-off“, „download“, „share“ */
	'wifi-off': [
		'M12 20h.01',
		'M8.5 16.429a5 5 0 0 1 7 0',
		'M5 12.859a10 10 0 0 1 5.17-2.69',
		'M19 12.859a10 10 0 0 0-2.007-1.523',
		'M2 8.82a15 15 0 0 1 4.177-2.643',
		'M22 8.82a15 15 0 0 0-11.288-3.764',
		'm2 2 20 20'
	],
	download: ['M12 15V3', 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'm7 10 5 5 5-5'],
	// Block E2b: Rezepte importieren (Datei hochladen, Webseite, Foto).
	upload: ['M12 3v12', 'm17 8-5-5-5 5', 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'],
	link: [
		'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71',
		'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'
	],
	camera: [
		'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z',
		{ kreis: { cx: 12, cy: 13, r: 3 } }
	],
	share: ['M12 2v13', 'm16 6-4-4-4 4', 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8'],
	pencil: [
		'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
		'm15 5 4 4'
	],
	'triangle-alert': [
		'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3',
		'M12 9v4',
		'M12 17h.01'
	],

	/* Abschnitte im Stammblatt und Marken */
	'id-card': [
		'M13 19a4 4 0 00-8 0',
		'M16 10h2',
		'M16 14h2',
		{ kreis: { cx: 9, cy: 12, r: 3 } },
		{ rechteck: { x: 2, y: 5, width: 20, height: 14, rx: 2 } }
	],
	smartphone: [
		'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z',
		'M12 18h.01'
	],
	monitor: [
		'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z',
		'M8 21h8',
		'M12 17v4'
	],
	fingerprint: [
		'M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4',
		'M14 13.12c0 2.38 0 6.38-1 8.88',
		'M17.29 21.02c.12-.6.43-2.3.5-3.02',
		'M2 12a10 10 0 0 1 18-6',
		'M2 16h.01',
		'M21.8 16c.2-2 .131-5.354 0-6',
		'M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2',
		'M8.65 22c.21-.66.45-1.32.57-2',
		'M9 6.8a6 6 0 0 1 9 5.2v2'
	],
	'shield-check': [
		'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z',
		'm9 12 2 2 4-4'
	],
	// Abholung: eine bekannte Person holt ab
	'user-round-check': [
		'M2 21a8 8 0 0 1 13.292-6',
		{ kreis: { cx: 10, cy: 8, r: 5 } },
		'm16 19 2 2 4-4'
	],
	'heart-pulse': [
		'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5',
		'M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27'
	],
	'message-square': [
		'M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z'
	],
	'users-round': [
		'M18 21a8 8 0 0 0-16 0',
		{ kreis: { cx: 10, cy: 8, r: 5 } },
		'M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3'
	],
	'notebook-pen': [
		'M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4',
		'M2 6h4',
		'M2 10h4',
		'M2 14h4',
		'M2 18h4',
		'M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z'
	],
	// Lucide „mail“: Kontaktanfrage (Rework P4)
	mail: [
		'm22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7',
		{ rechteck: { x: 2, y: 4, width: 20, height: 16, rx: 2 } }
	],
	lock: [{ rechteck: { x: 3, y: 11, width: 18, height: 11, rx: 2 } }, 'M7 11V7a5 5 0 0 1 10 0v4'],
	clock: [{ kreis: { cx: 12, cy: 12, r: 10 } }, 'M12 6v6l4 2'],
	calendar: kalender,
	'calendar-days': [
		...kalender,
		'M8 13h.01',
		'M12 13h.01',
		'M16 13h.01',
		'M8 17h.01',
		'M12 17h.01',
		'M16 17h.01'
	],
	// Lucide calendar-clock (D3: Überzeile „Deine Dienstwoche kommt“).
	'calendar-clock': [
		'M16 14v2.2l1.6 1',
		'M16 2v4',
		'M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5',
		'M3 10h5',
		'M8 2v4',
		{ kreis: { cx: 16, cy: 16, r: 6 } }
	],
	star: stern,

	/* Erlaubnisse im Stammblatt (`erlaubnisKatalog`) */
	footprints: [
		'M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z',
		'M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z',
		'M16 17h4',
		'M4 13h4'
	],
	car: [
		'M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2',
		{ kreis: { cx: 7, cy: 17, r: 2 } },
		'M9 17h6',
		{ kreis: { cx: 17, cy: 17, r: 2 } }
	],
	// Lucide „users“, gleiche Form wie `gruppen`
	users: [
		'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
		'M16 3.128a4 4 0 0 1 0 7.744',
		'M22 21v-2a4 4 0 0 0-3-3.87',
		{ kreis: { cx: 9, cy: 7, r: 4 } }
	],
	bike: [
		{ kreis: { cx: 18.5, cy: 17.5, r: 3.5 } },
		{ kreis: { cx: 5.5, cy: 17.5, r: 3.5 } },
		{ kreis: { cx: 15, cy: 5, r: 1 } },
		'M12 17.5V14l-3-3 4-3 2 3h2'
	],
	waves: [
		'M2 12q2.5 2 5 0t5 0 5 0 5 0',
		'M2 19q2.5 2 5 0t5 0 5 0 5 0',
		'M2 5q2.5 2 5 0t5 0 5 0 5 0'
	],
	/* Glocke (Rework P5): die Glocke selbst und je Art ein eigenes Icon. */
	bell: [
		// Lucide „bell“
		'M10.268 21a2 2 0 0 0 3.464 0',
		'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326'
	],
	'list-checks': [
		// Lucide „list-checks“: Aufgaben
		'm3 17 2 2 4-4',
		'm3 7 2 2 4-4',
		'M13 6h8',
		'M13 12h8',
		'M13 18h8'
	],
	megaphone: [
		// Lucide „megaphone“: Infos
		'M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z',
		'M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14',
		'M8 6v8'
	],
	inbox: [
		// Lucide „inbox“: Anfragen
		'M22 12h-6l-2 3h-4l-2-3H2',
		'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z'
	],
	bandage: [
		'M10 10.01h.01',
		'M10 14.01h.01',
		'M14 10.01h.01',
		'M14 14.01h.01',
		'M18 6v12',
		'M6 6v12',
		{ rechteck: { x: 2, y: 6, width: 20, height: 12, rx: 2 } }
	],
	sparkles: [
		// Lucide „sparkles“: Neuigkeiten der Startseite (Rework P6)
		'M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z',
		'M20 2v4',
		'M22 4h-4',
		{ kreis: { cx: 4, cy: 20, r: 2 } }
	],
	'circle-check': [
		// Lucide „circle-check“: „Alles erledigt“
		{ kreis: { cx: 12, cy: 12, r: 10 } },
		'm9 12 2 2 4-4'
	],
	/* Hinweise (D1, Spez. §3.3): `info` ist schon die Sprechblase der Navigation. */
	'circle-info': [
		// Lucide „info“: Hinweis „auskunft“
		{ kreis: { cx: 12, cy: 12, r: 10 } },
		'M12 16v-4',
		'M12 8h.01'
	],
	'circle-alert': [
		// Lucide „circle-alert“: Hinweis „dringend“
		{ kreis: { cx: 12, cy: 12, r: 10 } },
		{ linie: { x1: 12, y1: 8, x2: 12, y2: 12 } },
		{ linie: { x1: 12, y1: 16, x2: 12.01, y2: 16 } }
	],
	'sliders-horizontal': [
		'M21 4h-7',
		'M10 4H3',
		'M21 12h-9',
		'M8 12H3',
		'M21 20h-5',
		'M12 20H3',
		'M14 2v4',
		'M8 10v4',
		'M16 18v4'
	],
	search: [
		// Lucide „search“: Suche in der Anmeldeliste (Rework P10)
		'm21 21-4.34-4.34',
		{ kreis: { cx: 11, cy: 11, r: 8 } }
	],
	'tree-pine': [
		// Lucide „tree-pine“: Spiele für draußen (Rework P11)
		'm17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z',
		'M12 22v-3'
	],
	utensils: [
		// Lucide „utensils“: Ernährung in den Personendetails (Rework P10)
		'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2',
		'M7 2v20',
		'M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7'
	],
	'circle-x': [
		// Lucide „circle-x“: Status „abgesagt“ (Rework P9f2a)
		{ kreis: { cx: 12, cy: 12, r: 10 } },
		'm15 9-6 6',
		'm9 9 6 6'
	],
	'file-text': [
		// Lucide „file-text“: Anhang eines Extra-Dienstes, z. B. die Parte (Rework P9f2a)
		'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z',
		'M14 2v5a1 1 0 0 0 1 1h5',
		'M10 9H8',
		'M16 13H8',
		'M16 17H8'
	],
	/* Rework P9f2b: Arten der Minis-Termine, Stepper, Druck, Ablagefeld, später Gewand und Verlauf. */
	church: [
		// Lucide „church“: Gottesdienst
		'M10 9h4',
		'M12 7v5',
		'M14 22v-4a2 2 0 0 0-4 0v4',
		'M18 22V5.618a1 1 0 0 0-.553-.894l-4.553-2.277a2 2 0 0 0-1.788 0L6.553 4.724A1 1 0 0 0 6 5.618V22',
		'm18 7 3.447 1.724a1 1 0 0 1 .553.894V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9.382a1 1 0 0 1 .553-.894L6 7'
	],
	gem: [
		// Lucide „gem“: Hochzeit
		'M6 3h12l4 6-10 13L2 9Z',
		'M11 3 8 9l4 13 4-13-3-6',
		'M2 9h20'
	],
	palette: [
		// Lucide „palette“: Themes (Einstellungen → Aussehen)
		'M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z',
		'M13.5 6.5h.01',
		'M17.5 10.5h.01',
		'M8.5 7.5h.01',
		'M6.5 12.5h.01'
	],
	droplet: [
		// Lucide „droplet“: Taufe
		'M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z'
	],
	flame: [
		// Lucide „flame“: Begräbnis (Kerze)
		'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'
	],
	'hand-heart': [
		// Lucide „hand-heart“: Andacht
		'M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16',
		'm7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9',
		'm2 15 6 6',
		'M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12Z'
	],
	// Lucide „plus“ und „minus“: Stepper, Menü „Neu“
	plus: ['M5 12h14', 'M12 5v14'],
	minus: ['M5 12h14'],
	// Lucide „send“: Papierflieger der Rückmeldung „Gesendet“ (Haken app-weit)
	send: [
		'M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z',
		'm21.854 2.147-10.94 10.939'
	],
	printer: [
		// Lucide „printer“: Plan drucken
		'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2',
		'M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6',
		{ rechteck: { x: 6, y: 14, width: 12, height: 8, rx: 1 } }
	],
	paperclip: [
		// Lucide „paperclip“: Ablagefeld
		'm16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551'
	],
	shirt: [
		// Lucide „shirt“: Gewand
		'M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z'
	],
	history: [
		// Lucide „history“: Verlauf
		'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8',
		'M3 3v5h5',
		'M12 7v5l4 2'
	],
	eye: [
		// Lucide „eye“: Kategorie wieder einblenden (20.12.)
		'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0',
		{ kreis: { cx: 12, cy: 12, r: 3 } }
	],
	'eye-off': [
		// Lucide „eye-off“: Kategorie mit Buchungen ausblenden statt löschen
		'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49',
		'M14.084 14.158a3 3 0 0 1-4.242-4.242',
		'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143',
		'm2 2 20 20'
	],
	tag: [
		// Lucide „tag“: Kategorien je Lager einstellen
		'M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z',
		{ kreis: { cx: 7.5, cy: 7.5, r: 0.5, fill: 'currentColor' } }
	],
	'calendar-check': [
		// Lucide „calendar-check“: Zusage zum Elternabend (Block F2)
		'M8 2v4',
		'M16 2v4',
		{ rechteck: { x: 3, y: 4, width: 18, height: 18, rx: 2 } },
		'M3 10h18',
		'm9 16 2 2 4-4'
	],
	'list-ordered': [
		// Lucide „list-ordered“: Tagesordnung (Block F2)
		'M11 5h10',
		'M11 12h10',
		'M11 19h10',
		'M4 4h1v5',
		'M4 9h2',
		'M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02'
	],
	'calendar-x': [
		// Lucide „calendar-x“: kann nicht
		'M8 2v4',
		'M16 2v4',
		{ rechteck: { x: 3, y: 4, width: 18, height: 18, rx: 2 } },
		'M3 10h18',
		'm14 14-4 4',
		'm10 14 4 4'
	],
	// Lucide „bookmark“: Spiel merken (Entwurfsrunde 30.11.).
	bookmark: [
		'M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z'
	],
	// Lucide „moon“: abends draußen.
	moon: [
		'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401'
	],
	// Lucide „zap“: Last-Minute-Vorschlag (Block C).
	zap: [
		'M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z'
	],
	// Lucide „shuffle“: neu würfeln (Block C).
	shuffle: [
		'm18 14 4 4-4 4',
		'm18 2 4 4-4 4',
		'M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-7.6a4 4 0 0 1 3.3-1.7H22',
		'M2 6h1.972a4 4 0 0 1 3.6 2.2',
		'M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45'
	],
	// Lucide „calendar-plus“: Idee auf einen Termin legen (Block C).
	'calendar-plus': [
		'M8 2v4',
		'M16 2v4',
		'M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8',
		'M3 10h18',
		'M16 19h6',
		'M19 16v6'
	],
	// Lucide „sunrise“: Wecken im Lagerprogramm (Block E).
	sunrise: [
		'M12 2v8',
		'm4.93 10.93 1.41 1.41',
		'M2 18h2',
		'M20 18h2',
		'm19.07 10.93-1.41 1.41',
		'M22 22H2',
		'm8 6 4-4 4 4',
		'M16 18a4 4 0 0 0-8 0'
	],
	// Lucide „cloud-rain“: Plan B bei Regen (Block E).
	'cloud-rain': [
		'M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242',
		'M16 14v6',
		'M8 14v6',
		'M12 16v6'
	],
	// Block F (Elternbriefe), Lucide 1.70.0
	'mail-open': [
		// Lucide „mail-open“: gelesener Brief, Elternbriefe
		'M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z',
		'm22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10'
	],
	scissors: [
		// Lucide „scissors“: Abschnitt zum Abtrennen
		{ kreis: { cx: 6, cy: 6, r: 3 } },
		'M8.12 8.12 12 12',
		'M20 4 8.12 15.88',
		{ kreis: { cx: 6, cy: 18, r: 3 } },
		'M14.8 14.8 20 20'
	],
	backpack: [
		// Lucide „backpack“: Packliste
		'M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z',
		'M8 10h8',
		'M8 18h8',
		'M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6',
		'M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2'
	],
	phone: [
		// Feather „phone“: Lagertelefon
		'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z'
	],
	coins: [
		// Lucide „coins“: Kosten
		{ kreis: { cx: 8, cy: 8, r: 6 } },
		'M18.09 10.37A6 6 0 1 1 10.34 18',
		'M7 6h1v4',
		'm16.71 13.88.7.71-2.82 2.82'
	],
	copy: [
		// Lucide „copy“: als neuen Entwurf kopieren
		{ rechteck: { x: 8, y: 8, width: 14, height: 14, rx: 2 } },
		'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'
	],
	type: [
		// Lucide „type“: Textbaustein
		'M12 4v16',
		'M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2',
		'M9 20h6'
	],
	'pen-line': [
		// Lucide „pen-line“: Gruß und Unterschrift
		'M12 20h9',
		'M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z'
	],
	heart: [
		// Lucide „heart“: Dank
		'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z'
	]
} satisfies Record<string, IconTeil[]>;

export type IconName = keyof typeof icons;
