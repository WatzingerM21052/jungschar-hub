<script lang="ts">
	import { asset } from '$app/paths';
	import { abzeichenBild } from '#lib/bilder.ts';
	import type { Abzeichen } from '#lib/demo/daten.ts';

	let { kind, abzeichen }: { kind: string; abzeichen: Abzeichen[] } = $props();

	// Eigene ID je Pass: Auf „Mehr → Abenteuer-Pass“ stehen mehrere Pässe nebeneinander.
	const uid = $props.id();
	const titelId = `pass-${uid}`;
	// Deutscher Genitiv: „Lenas“, aber „Jonas’“ (Name endet auf s, ß, x, z).
	const wessen = $derived(/[sßxz]$/i.test(kind) ? `${kind}’` : `${kind}s`);

	const erhalten = $derived(abzeichen.filter((a) => a.erhalten).length);
	// Leicht unterschiedliche Neigung, damit es wie aufgeklebt wirkt.
	const neigung = [-8, 6, -3, 4];
</script>

<section class="pass" aria-labelledby={titelId}>
	<div class="kopf">
		<h2 id={titelId}>{wessen} Abenteuer-Pass</h2>
		<span class="anzahl">{erhalten} Abzeichen</span>
	</div>
	<ul>
		{#each abzeichen as a, i (a.id)}
			<li class="sticker" class:leer={!a.erhalten}>
				<!-- Aufnäher aus der Bildwelt (Brief §11.4); der Name steht darunter. -->
				<img
					src={asset(abzeichenBild(a.erhalten ? a.id : 'frei'))}
					alt=""
					width="72"
					height="72"
					style="--neigung: {a.erhalten ? neigung[i % neigung.length] : 0}deg"
				/>
				<span>{a.titel}</span>
			</li>
		{/each}
	</ul>
	<p class="regel">Abzeichen gibt es für Erlebnisse, nicht für Fleißpunkte.</p>
</section>

<style>
	.pass {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.kopf {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.anzahl {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: var(--abstand-1);
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
	}
	/* Aufnäher mit Namen darunter; leicht geneigt, damit es wie aufgenäht wirkt. */
	.sticker {
		width: 78px;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--abstand-1);
		text-align: center;
		font-size: var(--text-etikett);
		font-weight: 700;
		line-height: 1.15;
		hyphens: manual;
		overflow-wrap: anywhere;
	}
	.sticker img {
		display: block;
		width: 72px;
		height: 72px;
		rotate: var(--neigung);
	}
	.leer {
		color: var(--text-leise);
		font-weight: 500;
	}
	.regel {
		margin: 0;
		font-size: 12px;
		color: var(--text-leise);
	}
</style>
