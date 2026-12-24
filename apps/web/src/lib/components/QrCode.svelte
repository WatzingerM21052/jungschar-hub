<script lang="ts">
	import encodeQR from 'qr';

	/*
	 * QR-Code als SVG, entsteht am Gerät. Immer schwarz auf weiß mit breitem Rand,
	 * auch im Dunkelmodus: Manche Kameras lesen helle Codes auf dunklem Grund nicht.
	 */
	let { text, name }: { text: string; name: string } = $props();

	const felder = $derived(encodeQR(text, 'raw', { border: 4 }));
	const pfad = $derived(
		felder.flatMap((zeile, y) => zeile.map((an, x) => (an ? `M${x} ${y}h1v1h-1z` : ''))).join('')
	);
</script>

<svg
	role="img"
	aria-label={name}
	viewBox="0 0 {felder.length} {felder.length}"
	shape-rendering="crispEdges"
>
	<rect width="100%" height="100%" fill="#fff" />
	<path d={pfad} fill="#000" />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		border-radius: var(--radius-mittel);
	}
</style>
