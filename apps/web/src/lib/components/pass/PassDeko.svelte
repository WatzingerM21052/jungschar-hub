<svelte:options namespace="svg" />

<script lang="ts">
	import type { Deko, Jahreszeit } from '#lib/pass/wanderkarte.ts';
	import { dunkel } from '#lib/darstellung/modus.svelte.ts';
	import { nachtTon } from '#lib/landschaft/kit.ts';

	/*
	 * Ein Stück Landschaft der Wanderkarte, gezeichnet um seinen Fußpunkt
	 * (0, 0). Bäume, Büsche, Zelt und Co. werfen einen weichen Schatten; die
	 * Kronen haben Licht oben links und Schatten unten rechts.
	 */
	let { d }: { d: Deko } = $props();
	/* Nachts dieselbe Zeichnung im Mondlicht (13.12., wie die Spielbilder). */
	const nf = (c: string) => (dunkel() && c.startsWith('#') ? nachtTon(c) : c);

	const LAUB = ['#d9822b', '#b8312f', '#e0b23a'];
	const LAUB_DUNKEL = ['#b4651c', '#8f2422', '#b98d22'];
	const BLUMEN = ['#f2a7c3', '#fdc638', '#ffffff'];
	const GRUEN = ['#5f9a6a', '#4f8a5d', '#77aa6c'];
	const GRUEN_DUNKEL = ['#467a52', '#3b6d48', '#5a8c52'];
	const BUSCH: Record<Jahreszeit, [string, string]> = {
		winter: ['#6f8f86', '#58776f'],
		fruehling: ['#86b86c', '#6a9c55'],
		sommer: ['#5f9a6a', '#467a52'],
		herbst: ['#c9772e', '#a65d1f']
	};
	const schmetterling = (v: number) => (v === 2 ? '#019aaa' : BLUMEN[v]);
</script>

<g transform="translate({d.x.toFixed(1)} {d.y.toFixed(1)}) scale({d.s.toFixed(2)})">
	{#if d.art === 'tanne' || d.art === 'tanne-schnee'}
		<ellipse cx="4" cy="1" rx="17" ry="4" fill={nf('#173b2f')} opacity="0.13" />
		<rect x="-2" y="-7" width="4" height="8" fill={nf('#6b5226')} />
		<path d="M0 -48 L16 -25 H9 L20 -7 H-20 L-9 -25 H-16Z" fill={nf('#3f6f63')} />
		<path d="M0 -48 L16 -25 H9 L20 -7 H2 Z" fill={nf('#335d52')} />
		{#if d.art === 'tanne-schnee'}
			<path
				d="M0 -48 L7 -37 Q0 -34 -7 -37Z M-9 -25 L9 -25 L12 -21 Q0 -18 -12 -21Z M-20 -7 L-17 -11 Q0 -7 17 -11 L20 -7Z"
				fill={nf('#fff')}
			/>
		{/if}
	{:else if d.art === 'schneefleck'}
		<ellipse cy="1" rx="19" ry="5" fill={nf('#cfdde3')} />
		<ellipse rx="18" ry="4.5" fill={nf('#fff')} />
		<ellipse cx="13" cy="3" rx="8" ry="2.6" fill={nf('#fff')} />
	{:else if d.art === 'flocke'}
		<g transform="rotate({d.r})" stroke={nf('#a9c3cf')} stroke-width="1.3" stroke-linecap="round">
			<path d="M0 -6V6M-5.2 -3L5.2 3M-5.2 3L5.2 -3" />
		</g>
	{:else if d.art === 'schneemann'}
		<ellipse cx="2" cy="1" rx="18" ry="4" fill={nf('#9fb4bc')} opacity="0.4" />
		<circle cy="-11" r="12" fill={nf('#fff')} stroke={nf('#cbd8dd')} />
		<circle cy="-29" r="8.5" fill={nf('#fff')} stroke={nf('#cbd8dd')} />
		<path d="M-8 -22 h16 v4 h-4 v8 h-4 v-8 h-8z" fill={nf('#b8312f')} />
		<path d="M0 -29 l8 2 l-8 1z" fill={nf('#e58a2e')} />
		<circle cx="-3" cy="-32" r="1.2" fill={nf('#15282a')} />
		<circle cx="3" cy="-32" r="1.2" fill={nf('#15282a')} />
		<path d="M-6 -37 h12 l-2 -8 h-8z" fill={nf('#2c3d63')} />
		<path d="M-11 -14 l-9 -7 M11 -14 l9 -7" stroke={nf('#6b5226')} stroke-width="1.5" />
	{:else if d.art === 'schlitten'}
		<ellipse cx="2" cy="2" rx="18" ry="3" fill={nf('#9fb4bc')} opacity="0.4" />
		<path d="M-16 0 h28 q6 0 6 -5" stroke={nf('#6b5226')} stroke-width="2" fill="none" />
		<rect x="-14" y="-10" width="24" height="5" rx="1.5" fill={nf('#b8312f')} />
		<path d="M-10 -5 v5 M6 -5 v5" stroke={nf('#6b5226')} stroke-width="2" />
		<path d="M10 -9 q12 -2 14 -12" stroke={nf('#8a6a3c')} stroke-width="1" fill="none" />
	{:else if d.art === 'bluetenbaum' || d.art === 'laubbaum' || d.art === 'herbstbaum'}
		{@const hell =
			d.art === 'bluetenbaum' ? '#f4bfd0' : d.art === 'herbstbaum' ? LAUB[d.v] : GRUEN[d.v]}
		{@const dunkel =
			d.art === 'bluetenbaum'
				? '#e39ab3'
				: d.art === 'herbstbaum'
					? LAUB_DUNKEL[d.v]
					: GRUEN_DUNKEL[d.v]}
		<ellipse cx="6" cy="1" rx="18" ry="4.5" fill={nf('#173b2f')} opacity="0.13" />
		<path d="M-2.5 1 v-17 q2.5 -3 5 0 v17z" fill={nf('#6b5226')} />
		<path d="M0 -14 l-6 -6 M1 -18 l5 -5" stroke={nf('#6b5226')} stroke-width="1.6" />
		<circle cx="-7" cy="-24" r="10" fill={nf(hell)} />
		<circle cx="7" cy="-25" r="11" fill={nf(dunkel)} />
		<circle cy="-33" r="12" fill={nf(hell)} />
		<circle cx="4" cy="-28" r="9" fill={nf(dunkel)} opacity="0.55" />
		<circle cx="-5" cy="-37" r="4.5" fill={nf('#fff')} opacity="0.18" />
		{#if d.art === 'bluetenbaum'}
			<circle cx="-8" cy="-27" r="1.8" fill={nf('#fff')} />
			<circle cx="6" cy="-22" r="1.8" fill={nf('#fff')} />
			<circle cx="2" cy="-38" r="1.5" fill={nf('#fff')} />
			<circle cx="10" cy="-31" r="1.4" fill={nf('#fff')} />
		{:else if d.art === 'herbstbaum'}
			<path d="M14 -6 q3 -2 2 2z M-12 -3 q2 -3 3 1z" fill={nf(LAUB[(d.v + 1) % 3])} />
		{/if}
	{:else if d.art === 'blumen'}
		{#each [-7, 0, 7] as dx, k (k)}
			<path d="M{dx} 0 v-{6 + k * 2}" stroke={nf('#4f8a5d')} stroke-width="1.2" />
			<circle cx={dx} cy={-6 - k * 2} r="2.6" fill={nf(BLUMEN[(d.v + k) % 3])} />
			<circle cx={dx} cy={-6 - k * 2} r="0.9" fill={nf('#e0a020')} />
		{/each}
	{:else if d.art === 'tulpe'}
		<path d="M0 0 v-12" stroke={nf('#4f8a5d')} stroke-width="1.5" />
		<path d="M-1 -5 q-6 -2 -6 -8" stroke={nf('#4f8a5d')} stroke-width="2" fill="none" />
		<path d="M-4 -12 v-6 l2 2 l2 -3 l2 3 l2 -2 v6 q-4 3 -8 0z" fill={nf(LAUB[d.v])} />
	{:else if d.art === 'gras'}
		<path
			d="M-5 0 q1 -6 -2 -10 M0 0 q0 -7 2 -12 M5 0 q-1 -5 3 -8"
			stroke={nf(d.jz === 'herbst' ? '#a99a52' : d.jz === 'winter' ? '#8fa49a' : '#6f9f5f')}
			stroke-width="1.4"
			fill="none"
			stroke-linecap="round"
		/>
	{:else if d.art === 'busch'}
		<ellipse cx="3" cy="1" rx="14" ry="3.5" fill={nf('#173b2f')} opacity="0.12" />
		<circle cx="-6" cy="-6" r="7" fill={nf(BUSCH[d.jz][0])} />
		<circle cx="6" cy="-6" r="7.5" fill={nf(BUSCH[d.jz][1])} />
		<circle cy="-11" r="7.5" fill={nf(BUSCH[d.jz][0])} />
		{#if d.jz === 'winter'}
			<path d="M-8 -15 q8 -7 16 0 q-8 -3 -16 0z" fill={nf('#fff')} />
		{:else if d.jz === 'sommer'}
			<circle cx="-3" cy="-11" r="1.4" fill={nf('#b8312f')} />
			<circle cx="5" cy="-7" r="1.4" fill={nf('#b8312f')} />
		{/if}
	{:else if d.art === 'stein'}
		<ellipse cx="2" cy="1" rx="11" ry="3" fill={nf('#173b2f')} opacity="0.12" />
		<path d="M-10 0 q-1 -8 6 -10 q8 -2 13 4 q2 4 0 6z" fill={nf('#a3aaab')} />
		<path d="M-6 -7 q4 -3 9 -2" stroke={nf('#c6cccd')} stroke-width="2" fill="none" />
		{#if d.jz === 'winter'}
			<path d="M-7 -8 q7 -6 15 -1 q-7 -2 -15 1z" fill={nf('#fff')} />
		{/if}
	{:else if d.art === 'vogel'}
		<g
			transform="translate(0 -34)"
			stroke={nf('#3a4b4c')}
			stroke-width="1.3"
			fill="none"
			stroke-linecap="round"
		>
			<path d="M-6 0 q3 -3 6 0 q3 -3 6 0" />
			<path d="M8 -7 q2.4 -2.4 4.8 0 q2.4 -2.4 4.8 0" />
			<path d="M-14 -9 q2 -2 4 0 q2 -2 4 0" />
		</g>
	{:else if d.art === 'vogelhaus'}
		<ellipse cx="3" cy="1" rx="10" ry="3" fill={nf('#173b2f')} opacity="0.12" />
		<rect x="-1.5" y="-30" width="3" height="31" fill={nf('#8a6a3c')} />
		<rect x="-9" y="-44" width="18" height="15" rx="1" fill={nf('#d9b77e')} />
		<path d="M-12 -43 L0 -53 L12 -43z" fill={nf('#b8312f')} />
		<circle cy="-37" r="3" fill={nf('#5a4320')} />
	{:else if d.art === 'zelt'}
		<ellipse cx="4" cy="1" rx="27" ry="5" fill={nf('#173b2f')} opacity="0.12" />
		<path d="M-24 0 L0 -30 L24 0Z" fill={nf('#ead8ac')} stroke={nf('#c9ad78')} />
		<path d="M0 -30 L24 0 H8Z" fill={nf('#dcc592')} />
		<path d="M0 -30 L-7 0 H7Z" fill={nf('#1b4e48')} />
		<path d="M0 -30 v-11" stroke={nf('#8a6a3c')} stroke-width="1.5" />
		<path d="M0 -41 l10 3 l-10 3z" fill={nf('#b8312f')} />
		<path d="M-24 0 l-8 2 M24 0 l8 2" stroke={nf('#8a6a3c')} />
	{:else if d.art === 'lagerfeuer'}
		<ellipse rx="16" ry="4" fill={nf('#173b2f')} opacity="0.12" />
		{#each [-12, -6, 0, 6, 12] as sx (sx)}
			<ellipse cx={sx} cy={Math.abs(sx) === 12 ? -1 : 1} rx="3.4" ry="2.4" fill={nf('#9aa1a2')} />
		{/each}
		<path
			d="M-9 -2 l18 -5 M-9 -7 l18 5"
			stroke={nf('#6b5226')}
			stroke-width="3"
			stroke-linecap="round"
		/>
		<path class="flamme" d="M0 -22 q8 8 4 15 q-4 4 -8 0 q-4 -7 4 -15z" fill={nf('#f08a24')} />
		<path d="M0 -15 q4 4 2 8 q-2 2 -4 0 q-2 -4 2 -8z" fill={nf('#fdc638')} />
	{:else if d.art === 'schmetterling'}
		<g transform="translate(0 -14) rotate({(d.r % 40) - 20})">
			<ellipse cx="-4" cy="-3" rx="4" ry="3" fill={nf(schmetterling(d.v))} />
			<ellipse cx="4" cy="-3" rx="4" ry="3" fill={nf(schmetterling(d.v))} />
			<ellipse cx="-3" cy="1" rx="2.6" ry="2" fill={nf(schmetterling(d.v))} opacity="0.8" />
			<ellipse cx="3" cy="1" rx="2.6" ry="2" fill={nf(schmetterling(d.v))} opacity="0.8" />
			<path d="M0 -6 v8" stroke={nf('#15282a')} stroke-width="1" />
		</g>
	{:else if d.art === 'blatt'}
		<path transform="rotate({d.r})" d="M0 -5 q5 3 0 10 q-5 -7 0 -10z" fill={nf(LAUB[d.v])} />
	{:else if d.art === 'pilz'}
		<ellipse cx="2" cy="1" rx="8" ry="2" fill={nf('#173b2f')} opacity="0.12" />
		<rect x="-2" y="-6" width="4" height="6" rx="1" fill={nf('#f6ecd8')} />
		<path d="M-8 -5 q8 -12 16 0z" fill={nf('#b8312f')} />
		<circle cx="-2" cy="-8" r="1.2" fill={nf('#fff')} />
		<circle cx="3" cy="-7" r="1" fill={nf('#fff')} />
	{:else if d.art === 'kuerbis'}
		<ellipse cx="2" cy="1" rx="13" ry="3" fill={nf('#173b2f')} opacity="0.12" />
		<ellipse cx="-4" cy="-6" rx="6" ry="6" fill={nf('#d9822b')} />
		<ellipse cx="4" cy="-6" rx="6" ry="6" fill={nf('#d9822b')} />
		<ellipse cy="-6" rx="5" ry="6.5" fill={nf('#e8973a')} />
		<path d="M0 -12 q1 -4 3 -5" stroke={nf('#4f6b2f')} stroke-width="1.6" fill="none" />
	{:else if d.art === 'drachen'}
		<!-- Drachen hoch über der Wiese, die Schnur führt zum Boden. -->
		<path d="M0 0 Q-10 -30 14 -62" stroke={nf('#8a6a3c')} stroke-width="0.8" fill="none" />
		<g transform="translate(14 -70) rotate(-14)">
			<path d="M0 -12 L9 0 L0 14 L-9 0Z" fill={nf('#b8312f')} />
			<path d="M0 -12 L9 0 L0 0Z M0 14 L-9 0 L0 0Z" fill={nf('#fdc638')} />
			<path d="M0 14 q-4 6 0 10 q4 4 0 10" stroke={nf('#8a6a3c')} stroke-width="0.8" fill="none" />
			<path d="M-2 22 l4 0 M-2 30 l4 0" stroke={nf('#019aaa')} stroke-width="2" />
		</g>
	{/if}
</g>

<style>
	@media (prefers-reduced-motion: no-preference) {
		.flamme {
			transform-box: fill-box;
			transform-origin: 50% 100%;
			animation: flackern 1.6s ease-in-out infinite alternate;
		}
	}
	@keyframes flackern {
		to {
			scale: 0.9 1.08;
		}
	}
</style>
