<script lang="ts">
	import type { NavEintrag } from '#lib/navigation.ts';

	let { name, groesse = 22 }: { name: NavEintrag['icon']; groesse?: number } = $props();

	const pfade: Record<NavEintrag['icon'], string> = {
		start: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
		kalender:
			'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4',
		// Zelt mit Boden, offenem Eingang und Wimpel (Design-Runde D1), nie wie ein Warndreieck.
		aktionen: 'M2 20h20M4 20l8-12 8 12M9.5 20l2.5-5.5 2.5 5.5M12 8V3l4 1.5-4 1.5',
		minis: 'M12 3v18M7 8h10',
		mehr: 'M4 7h16M4 12h16M4 17h16',
		spiele: 'M7 7h10l3 10a2 2 0 0 1-3 2l-3-3h-4l-3 3a2 2 0 0 1-3-2zM9 11h2M10 10v2M15 11h.01',
		fundbuero: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
		galerie: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9h.01',
		hilfe: 'M12 21s-7-4.5-7-11a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 6.5-7 11-7 11z',
		leitung:
			'M9 4h6v3H9zM9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M9 12l2 2 4-4M9 17h6',
		dienstplan: 'M4 5h16v15H4zM4 10h16M10 10v10M8 3v4M16 3v4',
		gruppen:
			'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6.5 6.5 0 0 1 3.5 6',
		abzeichen: 'M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z',
		info: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
		person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 21a7.5 7.5 0 0 1 15 0',
		einstellungen:
			'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .5-1.5-1.5L17 5l-3-1-1 2h-2L10 4 7 5l.5 2L6 8.5 4 8l-1 3 2 1v0l-2 1 1 3 2-.5L7.5 17 7 19l3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3z'
	};
</script>

<svg
	width={groesse}
	height={groesse}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	<path d={pfade[name]} />
</svg>
