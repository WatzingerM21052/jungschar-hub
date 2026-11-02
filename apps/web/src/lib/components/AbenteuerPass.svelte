<script lang="ts">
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
			<li
				class="sticker {a.farbe}"
				class:leer={!a.erhalten}
				style="--neigung: {a.erhalten ? neigung[i % neigung.length] : 0}deg"
			>
				{a.titel}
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
	.sticker {
		width: 62px;
		height: 62px;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		text-align: center;
		font-size: 11px;
		font-weight: 700;
		line-height: 1.1;
		padding: var(--abstand-1);
		hyphens: manual;
		overflow-wrap: anywhere;
		transform: rotate(var(--neigung));
		box-shadow:
			0 0 0 3px var(--flaeche),
			0 0 0 5px var(--rand);
	}
	.petrol {
		background: var(--akzent);
		color: var(--akzent-text);
		--rand: var(--akzent);
	}
	.gelb {
		background: var(--hinweis);
		color: var(--text);
		--rand: var(--zweit-akzent);
	}
	.rot {
		background: var(--farbe-wappen-rot);
		color: #ffffff;
		--rand: var(--farbe-wappen-rot);
	}
	.leer {
		background: transparent;
		color: var(--text-leise);
		border: 2px dashed #8fb4b6;
		box-shadow: none;
	}
	.regel {
		margin: 0;
		font-size: 12px;
		color: var(--text-leise);
	}
</style>
