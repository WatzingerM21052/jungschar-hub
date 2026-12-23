<script lang="ts">
	/*
	 * Gruppenszene im Jungschar-Ausweis (Entwurf 6.12., „Kombi C4 + C5“): Wald
	 * mit Zelt für die Gruppen, Kirche für die Minis. Eigene Grafik, rein
	 * dekorativ. `ausschnitt` wählt den Bildausschnitt (breit am PC, flach am
	 * Handy), die Szene füllt ihren Block immer ganz (`slice`). Im Dunkeln
	 * (12.12.) ist Nacht: Nachthimmel, Mond statt Sonne, keine Wolken, jede
	 * Farbe dunkler bei gleichem Farbton (`nachtTon`, farbig, nicht grau), Fenster warm.
	 */
	import { dunkel } from '#lib/darstellung/modus.svelte.ts';
	import { nachtTon } from '#lib/landschaft/kit.ts';
	let { art, ausschnitt = '0 30 240 240' }: { art: 'wald' | 'kirche'; ausschnitt?: string } =
		$props();

	const nacht = $derived(dunkel());
	/** Nachts weiter links, sonst schaut der Mond hinter der Gruppen-Marke hervor (H-BER-08). */
	const mondX = $derived(nacht ? 118 : 178);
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
	].map(([x, h]) => ({
		dunkel: `M${x - h * 0.36} 158L${x} ${158 - h}L${x + h * 0.36} 158Z`,
		hell: `M${x - h * 0.36} 158L${x} ${158 - h}L${x - 1} 158Z`
	}));
	const baeume = [
		[40, 16],
		[60, 12],
		[178, 18],
		[202, 13]
	].map(([x, r]) => ({ x, r }));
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
		<circle cx={mondX} cy="62" r="52" fill="url(#{schein})" />
		<circle cx={mondX} cy="62" r={nacht ? 13 : 20} fill={nacht ? '#f3efe0' : '#fff4d6'} />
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
		<path d="M0 150C40 128 90 156 140 136S210 124 240 132V300H0Z" fill={f('#8fb87e')} />
		{#each tannen as t, i (i)}
			<path d={t.dunkel} fill={f('#2f6b45')} />
			<path d={t.hell} fill={f('#3f8556')} />
		{/each}
		<path d="M0 166C60 150 120 176 180 160S230 156 240 158V300H0Z" fill={f('#5f9a62')} />
		<path d="M96 170L120 136L144 170Z" fill={f('#e98a3c')} />
		<path d="M120 136L144 170H122Z" fill={f('#c4672a')} />
		<path d="M114 170L120 152L126 170Z" fill={f('#7a3d18')} />
		<path d="M0 186C70 176 150 196 240 182V300H0Z" fill={f('#3f7a52')} />
		<path
			d="M20 200q2-6 1-9M24 200q0-7 2-10M70 214q2-6 1-9M74 214q0-7 2-10M180 206q2-6 1-9M184 206q0-7 2-10"
			stroke={f('#2f6b45')}
			stroke-width="1.4"
			fill="none"
			stroke-linecap="round"
		/>
		<path d="M0 300V230C80 220 160 238 240 226V300Z" fill={f('#2f6b45')} />
	{:else}
		<circle cx="56" cy="58" r="46" fill="url(#{schein})" />
		<circle cx="56" cy="58" r={nacht ? 12 : 17} fill={nacht ? '#f3efe0' : '#fff8e4'} />
		{#if !nacht}
			<path d="M150 46q6-8 14-2q8-6 14 2h-28z" fill={f('#ffffff')} opacity=".85" />
		{/if}
		<path
			d="M0 130L40 108L80 124L120 96L160 120L200 102L240 118V300H0Z"
			fill={f('#a9b9c9')}
			opacity=".6"
		/>
		<path d="M0 150C50 130 100 156 150 138S220 128 240 134V300H0Z" fill={f('#9cc08c')} />
		<path d="M104 152V118H150V152Z" fill={f('#f3e9d4')} />
		<path d="M100 120L112 104H146L154 120Z" fill={f('#9a5434')} />
		<path d="M86 152V92H104V152Z" fill={f('#fbf4e4')} />
		<path d="M83 93L95 66L107 93Z" fill={f('#8a4b2a')} />
		<path d="M95 66V54M90 59H100" stroke={f('#b08a3e')} stroke-width="2.2" stroke-linecap="round" />
		<path
			d="M92 102h6v10h-6zM112 128h6v10h-6zM126 128h6v10h-6zM140 128h6v10h-6z"
			fill={nacht ? '#f2d488' : '#6f87a8'}
		/>
		<path d="M90 152h4v-10a4 4 0 0 1 8 0v10" fill={f('#7a4a2a')} />
		{#each baeume as b, i (i)}
			<rect x={b.x - 2} y={150 - b.r} width="4" height={b.r} fill={f('#6b4a2e')} />
			<circle cx={b.x} cy={150 - b.r * 1.3} r={b.r} fill={f('#4f8a58')} />
			<circle cx={b.x - b.r * 0.3} cy={150 - b.r * 1.5} r={b.r * 0.45} fill={f('#6aa66b')} />
		{/each}
		<path d="M0 168C60 154 130 178 240 162V300H0Z" fill={f('#6c9d64')} />
		<path
			d="M128 300C126 240 120 200 118 156L124 156C130 200 140 240 150 300Z"
			fill={f('#efe3c8')}
			opacity=".9"
		/>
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
</style>
