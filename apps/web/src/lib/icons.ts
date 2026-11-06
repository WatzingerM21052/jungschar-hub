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
	dienstplan: [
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
	einstellungen: [
		// Lucide „settings“
		'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915',
		{ kreis: { cx: 12, cy: 12, r: 3 } }
	],

	/* Bedienung: Pfeile, Haken, Menü, Schließen */
	'chevron-right': ['m9 18 6-6-6-6'],
	'chevron-left': ['m15 18-6-6 6-6'],
	'arrow-left': ['m12 19-7-7 7-7', 'M19 12H5'],
	check: ['M20 6 9 17l-5-5'],
	ellipsis: [
		{ kreis: { cx: 12, cy: 12, r: 1 } },
		{ kreis: { cx: 19, cy: 12, r: 1 } },
		{ kreis: { cx: 5, cy: 12, r: 1 } }
	],
	x: ['M18 6 6 18', 'm6 6 12 12'],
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
	star: stern
} satisfies Record<string, IconTeil[]>;

export type IconName = keyof typeof icons;
