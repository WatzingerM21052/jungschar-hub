<script lang="ts" module>
	import type { Spiel } from '#lib/demo/spiele.ts';
	import type { EigenesBild } from '#lib/eigenesBild.ts';

	/** Leer: die Szene, die von selbst zur Idee passt. */
	export type IdeenBildWert = '' | NonNullable<Spiel['motiv']> | EigenesBild;
</script>

<script lang="ts">
	import BildAuswahl from '#lib/components/bild/BildAuswahl.svelte';
	import SpielBild from '#lib/components/spiele/SpielBild.svelte';
	import { istEigenesBild } from '#lib/eigenesBild.ts';
	import type { Szene } from '#lib/ideenszene.ts';
	import { geraet } from '#lib/testraum/art.ts';

	/*
	 * Bild einer Idee (Entscheidung 0028): die Szene, die die App aus den
	 * Eckdaten malt, oder im echten Konto ein eigenes Bild. Spiele haben dazu
	 * ein paar Motive. Gibt es nichts zu wählen, steht hier auch nichts.
	 */
	let {
		wert = $bindable(),
		idee,
		szene,
		motive = false
	}: {
		wert: IdeenBildWert;
		idee: Pick<Spiel, 'id' | 'ort' | 'abends'> & Partial<Pick<Spiel, 'titel' | 'kurz'>>;
		/** Rituale, Stunden und Geschichten geben ihre Szene vor. */
		szene?: Szene;
		motive?: boolean;
	} = $props();

	type Vorlage = Exclude<IdeenBildWert, EigenesBild>;
	const MOTIVE: { id: Vorlage; name: string }[] = [
		{ id: 'ball', name: 'Ball' },
		{ id: 'zeichnen', name: 'Zeichnen' },
		{ id: 'karten', name: 'Karten' },
		{ id: 'sessel', name: 'Sesselkreis' }
	];
	const vorlagen = $derived(
		[{ id: '' as Vorlage, name: 'Passend zur Idee' }, ...(motive ? MOTIVE : [])].map((v) => ({
			...v,
			bild: ''
		}))
	);
</script>

{#if motive || geraet.echt || istEigenesBild(wert)}
	<div class="wahl" role="group" aria-label="Bild">
		<span class="titel" aria-hidden="true">Bild</span>
		<BildAuswahl bind:wert {vorlagen} bezeichnung="Bild">
			{#snippet gemalt(motiv)}
				<SpielBild spiel={{ ...idee, motiv: motiv || undefined }} {szene} mitte />
			{/snippet}
		</BildAuswahl>
	</div>
{/if}

<style>
	.wahl {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.titel {
		font-weight: 700;
		font-size: var(--text-mittel);
	}
</style>
