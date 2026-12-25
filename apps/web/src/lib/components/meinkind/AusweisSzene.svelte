<script lang="ts">
	/*
	 * Gruppenszene im Jungschar-Ausweis (Entwurf 6.12., „Kombi C4 + C5“): Wald
	 * mit Zelt für die Gruppen, Kirche für die Minis. Eigene Grafik, rein
	 * dekorativ. `ausschnitt` wählt den Bildausschnitt (breit am PC, flach am
	 * Handy), die Szene füllt ihren Block immer ganz (`slice`). Im Dunkeln
	 * (12.12.) ist Nacht: Nachthimmel, Mond statt Sonne, keine Wolken, jede
	 * Farbe dunkler bei gleichem Farbton (`nachtTon`, farbig, nicht grau), Fenster warm.
	 */
	import { asset } from '$app/paths';
	import { dunkel } from '#lib/darstellung/modus.svelte.ts';
	import { halme, laubbaum, nachtTon, tanne } from '#lib/landschaft/kit.ts';
	let { art, ausschnitt = '0 30 240 240' }: { art: 'wald' | 'kirche'; ausschnitt?: string } =
		$props();

	const nacht = $derived(dunkel());
	/** Links der Gruppen-Marke und so tief, dass auch der flache Ausschnitt am Handy ihn ganz zeigt. */
	const mondX = $derived(nacht ? 118 : 146);
	/** Tagfarbe oder ihre Nachtfassung. */
	const f = (farbe: string) => (nacht ? nachtTon(farbe, 0.45) : farbe);

	const uid = $props.id();
	const himmel = `himmel-${uid}`;
	const schein = `schein-${uid}`;

	const tannen = [
		[14, 40],
		[34, 52],
		[56, 36],
		[188, 46],
		[210, 58],
		[230, 40]
	].map(([x, h]) => tanne(x, 160, h * 1.08));
	const baeume = [
		[40, 16],
		[60, 12],
		[178, 18],
		[202, 13]
	].map(([x, r]) => laubbaum(x, 152, r));

	/* Feine Halme auf den Wiesen, je ein Pfad. */
	const HALME_FERN = halme(
		[
			[0, 164],
			[120, 170],
			[240, 160]
		],
		{ zahl: 60, tief: 16, hoehe: 4, saat: 81 }
	);
	const HALME_NAH = halme(
		[
			[0, 188],
			[120, 192],
			[240, 186]
		],
		{ zahl: 90, tief: 34, hoehe: 6, saat: 82 }
	);
	/* Dachziegel des Kirchenschiffs. */
	const ZIEGEL = [107.5, 111.5, 115.5]
		.map((y, i) => {
			const links = 112 - ((y - 104) / 16) * 12 + (i % 2) * 1.6;
			const n = Math.floor((146 + ((y - 104) / 16) * 8 - links) / 3.2);
			return `M${links.toFixed(1)} ${y}${'q1.6 2 3.2 0'.repeat(n)}`;
		})
		.join('');
</script>

<svg
	class="szene"
	viewBox={ausschnitt}
	preserveAspectRatio="xMidYMid slice"
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<linearGradient id={himmel} x1="0" y1="0" x2="0" y2="1">
			{#if nacht}
				<stop offset="0" stop-color="#0c1830" />
				<stop offset=".55" stop-color="#22355a" />
			{:else if art === 'wald'}
				<stop offset="0" stop-color="#fbe7b0" />
				<stop offset=".55" stop-color="#f4bf6c" />
			{:else}
				<stop offset="0" stop-color="#dbe8f3" />
				<stop offset=".55" stop-color="#f6e8cc" />
			{/if}
		</linearGradient>
		<radialGradient id={schein}>
			<stop offset="0" stop-color="#fff6dc" stop-opacity={nacht ? 0.35 : 0.9} />
			<stop offset="1" stop-color="#fff6dc" stop-opacity="0" />
		</radialGradient>
	</defs>
	<rect width="240" height="300" fill="url(#{himmel})" />
	{#if art === 'wald'}
		<circle cx={mondX} cy="84" r="52" fill="url(#{schein})" />
		<circle cx={mondX} cy="84" r={nacht ? 13 : 20} fill={nacht ? '#f3efe0' : '#fff4d6'} />
		{#if !nacht}
			<path
				d="M60 52q6-8 14-2q8-6 14 2h-28zM120 34q5-6 11-1q6-5 11 1h-22z"
				fill={f('#fffaf0')}
				opacity=".8"
			/>
		{/if}
		<path
			d="M0 132L30 112L58 126L92 98L128 122L160 104L200 124L240 108V300H0Z"
			fill={f('#c9a98a')}
			opacity=".55"
		/>
		<!-- Schattenseiten und Grate der Berge -->
		<path
			d="M30 112L58 126L62 150L44 146ZM92 98L128 122L132 148L104 146ZM160 104L200 124L204 146L172 146Z"
			fill={f('#9b7a5e')}
			opacity=".3"
		/>
		<path d="M0 150C40 128 90 156 140 136S210 124 240 132V300H0Z" fill={f('#8fb87e')} />
		{#each tannen as t, i (i)}
			<path d={t.stamm} fill={f('#6b4a2e')} />
			<path d={t.dunkel} fill={f('#2f6b45')} />
			<path d={t.hell} fill={f('#4a9362')} />
		{/each}
		<path d="M0 166C60 150 120 176 180 160S230 156 240 158V300H0Z" fill={f('#5f9a62')} />
		<path
			d={HALME_FERN}
			fill="none"
			stroke={f('#7fb87a')}
			stroke-width=".9"
			stroke-linecap="round"
			opacity=".7"
		/>
		<path
			d="M96 170l-7 3M144 170l7 3M120 136l-34 37"
			stroke={f('#e9d3a4')}
			stroke-width=".7"
			opacity=".8"
		/>
		<path d="M96 170L120 136L144 170Z" fill={f('#e98a3c')} />
		<path d="M120 136L144 170H122Z" fill={f('#c4672a')} />
		<path
			d="M125 144L131 170M130 151L137 170M115 144L104 170"
			fill="none"
			stroke={f('#8f4517')}
			stroke-width=".8"
			opacity=".6"
		/>
		<path d="M119 138L98 168" stroke={f('#ffc58a')} stroke-width="1" opacity=".8" />
		<path d="M114 170L120 152L126 170Z" fill={f('#7a3d18')} />
		<path d="M120 152L126 170H129.5Z" fill={f('#f6b06a')} />
		<path d="M0 186C70 176 150 196 240 182V300H0Z" fill={f('#3f7a52')} />
		<path
			d={HALME_NAH}
			fill="none"
			stroke={f('#5f9a62')}
			stroke-width="1"
			stroke-linecap="round"
			opacity=".7"
		/>
		<path
			d="M20 200q2-6 1-9M24 200q0-7 2-10M70 214q2-6 1-9M74 214q0-7 2-10M180 206q2-6 1-9M184 206q0-7 2-10"
			stroke={f('#2f6b45')}
			stroke-width="1.4"
			fill="none"
			stroke-linecap="round"
		/>
		<image class:nacht href={asset('bilder/szenen/ausweis-wald.svg')} width="240" height="240" />
		<path d="M0 300V230C80 220 160 238 240 226V300Z" fill={f('#2f6b45')} />
	{:else}
		<circle cx="56" cy="84" r="46" fill="url(#{schein})" />
		<circle cx="56" cy="84" r={nacht ? 12 : 17} fill={nacht ? '#f3efe0' : '#fff8e4'} />
		{#if !nacht}
			<path d="M150 46q6-8 14-2q8-6 14 2h-28z" fill={f('#ffffff')} opacity=".85" />
		{/if}
		<path
			d="M0 130L40 108L80 124L120 96L160 120L200 102L240 118V300H0Z"
			fill={f('#a9b9c9')}
			opacity=".6"
		/>
		<path
			d="M40 108L80 124L84 148L54 146ZM120 96L160 120L164 146L132 142ZM200 102L240 118V142L212 140Z"
			fill={f('#7f93a8')}
			opacity=".35"
		/>
		<path
			d="M40 108L32 113L38 117L46 114L52 115ZM120 96L110 102L117 107L124 104L132 105ZM200 102L190 107L198 111L206 108L211 108Z"
			fill={f('#ffffff')}
			opacity=".75"
		/>
		<path d="M0 150C50 130 100 156 150 138S220 128 240 134V300H0Z" fill={f('#9cc08c')} />
		<path d="M104 152V118H150V152Z" fill={f('#f3e9d4')} />
		<path d="M100 120L112 104H146L154 120Z" fill={f('#9a5434')} />
		<path d={ZIEGEL} fill="none" stroke={f('#7a3f26')} stroke-width=".8" />
		<path d="M112.5 104.6H146" stroke={f('#c98a62')} stroke-width="1" />
		<path d="M104 148.5H150V152H104Z" fill={f('#c9b894')} />
		<path d="M86 152V92H104V152Z" fill={f('#fbf4e4')} />
		<path d="M98 152V92H104V152Z" fill={f('#dfd0b0')} />
		<path d="M86 116.5H104M86 148.5H104" stroke={f('#c9b894')} stroke-width="1.2" />
		<path d="M83 93L95 66L107 93Z" fill={f('#8a4b2a')} />
		<path d="M95 66L107 93H97Z" fill={f('#6d3a1f')} />
		<path
			d="M91.5 75H98.5M89.5 80H100.5M87 85.5H103"
			stroke={f('#5a2f18')}
			stroke-width=".7"
			opacity=".6"
		/>
		<path d="M95 66V54M90 59H100" stroke={f('#b08a3e')} stroke-width="2.2" stroke-linecap="round" />
		<path
			d="M92 102h6v10h-6zM112 128h6v10h-6zM126 128h6v10h-6zM140 128h6v10h-6z"
			fill={nacht ? '#f2d488' : '#6f87a8'}
		/>
		<path d="M90 152h4v-10a4 4 0 0 1 8 0v10" fill={f('#7a4a2a')} />
		<path
			d="M95 102v10M92 107h6M115 128v10M129 128v10M143 128v10"
			stroke={f('#fbf4e4')}
			stroke-width=".7"
		/>
		{#each baeume as b, i (i)}
			<path d={b.stamm} fill={f('#6b4a2e')} />
			<path d={b.krone} fill={f('#4f8a58')} />
			<path d={b.schatten} fill={f('#3d7548')} />
			<path d={b.licht} fill={f('#74b074')} />
		{/each}
		<path d="M0 168C60 154 130 178 240 162V300H0Z" fill={f('#6c9d64')} />
		<path
			d={HALME_FERN}
			fill="none"
			stroke={f('#8fbf7f')}
			stroke-width=".9"
			stroke-linecap="round"
			opacity=".8"
		/>
		<path
			d={HALME_NAH}
			fill="none"
			stroke={f('#4d8456')}
			stroke-width="1"
			stroke-linecap="round"
			opacity=".7"
		/>
		<path
			d="M128 300C126 240 120 200 118 156L124 156C130 200 140 240 150 300Z"
			fill={f('#efe3c8')}
			opacity=".9"
		/>
		<image class:nacht href={asset('bilder/szenen/ausweis-kirche.svg')} width="240" height="240" />
		<path d="M0 300V228C80 218 160 236 240 224V300Z" fill={f('#4d8456')} />
	{/if}
</svg>

<style>
	.szene {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.nacht {
		filter: brightness(0.72) saturate(0.85);
	}
</style>
