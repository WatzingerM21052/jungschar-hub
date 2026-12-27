<script lang="ts">
	/*
	 * Bild eines Rituals, einer Gruppenstunde oder einer Spielgeschichte (24.12.):
	 * dieselbe Bühne wie bei den Spielen, mit der Szene aus `ideenszene`.
	 * In der Liste steht es oben auf der Karte, am Handy links daneben (wie bei
	 * den Spielen). `kopf`: breiter Streifen über dem Titel der Detailseite.
	 */
	import SpielBild from '#lib/components/spiele/SpielBild.svelte';
	import type { EigenesBild } from '#lib/eigenesBild.ts';
	import { ideenszene } from '#lib/ideenszene.ts';

	let {
		idee,
		kopf = false
	}: {
		idee: {
			id: string;
			art: string;
			ort?: 'drinnen' | 'draussen' | 'beides';
			abends?: boolean;
			anlass?: string;
			titel: string;
			kurz: string;
			bild?: EigenesBild;
		};
		kopf?: boolean;
	} = $props();
	const szene = $derived(ideenszene(idee));
	/* Rituale haben keinen Ort: am Feuer draußen, sonst im Gruppenraum. */
	const buehne = $derived({
		id: idee.id,
		bild: idee.bild,
		ort: idee.ort ?? (szene === 'feuer' || szene === 'lager' ? 'draussen' : 'drinnen'),
		abends: idee.abends ?? szene === 'feuer'
	});
</script>

<div class={['ideenbild', { kopfbild: kopf }]}>
	<SpielBild spiel={buehne} {szene} breit={kopf} mitte />
</div>

<style>
	.ideenbild {
		aspect-ratio: 16 / 7;
		margin: 0 calc(-1 * var(--abstand-4));
		overflow: hidden;
		border-radius: calc(var(--radius-gross) - 1px) calc(var(--radius-gross) - 1px) 0 0;
	}
	:global(li.karte > .ideenbild + .band) {
		margin-top: calc(-1 * var(--abstand-2));
		border-radius: 0;
	}
	.kopfbild {
		aspect-ratio: auto;
		height: clamp(160px, 24vw, 260px);
		margin: calc(-1 * var(--abstand-4)) calc(-1 * var(--abstand-5)) var(--abstand-4);
		border-radius: calc(var(--radius-gross) - 5px) calc(var(--radius-gross) - 5px) 0 0;
	}
	@media (max-width: 559px) {
		:global(li.karte:has(> .ideenbild)) {
			display: grid;
			grid-template-columns: 104px minmax(0, 1fr);
			grid-template-rows: auto auto auto 1fr;
			column-gap: var(--abstand-3);
			padding-left: 0;
		}
		.ideenbild:not(.kopfbild) {
			grid-row: 1 / span 4;
			aspect-ratio: auto;
			margin: 0 0 calc(-1 * var(--abstand-4));
			border-radius: calc(var(--radius-gross) - 1px) 0 0 calc(var(--radius-gross) - 1px);
			/* Das Bild richtet sich nach der Karte, nicht umgekehrt. */
			position: relative;
			--kinder: 0.62;
		}
		.ideenbild:not(.kopfbild) :global(.spielbild) {
			position: absolute;
			inset: 0;
		}
		:global(li.karte > .ideenbild + .band) {
			margin: 0 calc(-1 * var(--abstand-4)) 0 calc(-1 * var(--abstand-3));
			border-radius: 0 calc(var(--radius-gross) - 1px) 0 0;
		}
		.kopfbild {
			margin-inline: calc(-1 * var(--abstand-4));
		}
		/* Schmal: näher heran, damit man die Kinder gut sieht. */
		.kopfbild :global(svg.spielbild) {
			transform: scale(1.5);
			transform-origin: 50% 62%;
		}
	}
</style>
