<script lang="ts">
	import Feld from '#lib/components/Feld.svelte';
	import { istFrist, TAG_MS } from '#lib/verwaltung/fristen.ts';

	/* Eine Frist in Tagen (Entscheidung 0034), darunter steht, was sie bedeutet. */
	let {
		id,
		label,
		tage = $bindable(),
		von = 0,
		hoechstens,
		mitDatum = false
	}: {
		id: string;
		label: string;
		/** Leer, solange nichts Gültiges dasteht. */
		tage: number | null | undefined;
		von?: number;
		hoechstens: number;
		/** Für ein bestimmtes Kind: zeigt den Tag, bis zu dem es zurückkann. */
		mitDatum?: boolean;
	} = $props();
	const gueltig = $derived(istFrist(tage, von, hoechstens));
	const hilfe = $derived(
		!gueltig
			? undefined
			: tage === 0
				? 'Sofort endgültig, ohne Papierkorb.'
				: mitDatum
					? `Zurückholen geht bis ${new Date(Date.now() + (tage as number) * TAG_MS).toLocaleDateString('de-AT')}.`
					: `Höchstens ${hoechstens} Tage. 0 heißt sofort endgültig.`
	);
</script>

<Feld
	{id}
	{label}
	pflicht
	{hilfe}
	fehler={gueltig ? undefined : `Bitte eine ganze Zahl von ${von} bis ${hoechstens}.`}
>
	{#snippet children(a)}
		<input
			{...a}
			type="number"
			inputmode="numeric"
			min={von}
			max={hoechstens}
			step="1"
			bind:value={tage}
		/>
	{/snippet}
</Feld>
