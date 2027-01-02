<script lang="ts">
	import { onMount } from 'svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { absageText } from '#lib/testraum/kinder.ts';
	import { alsEintrag, type Marke } from '#lib/testraum/protokoll.ts';
	import { familienProtokollHolen } from '#lib/testraum/protokollFamilie.ts';
	import type { ProtokollEintrag } from '#lib/verwaltung/modell.ts';
	import { protokollBuendeln } from '#lib/verwaltung/protokoll.ts';
	import ProtokollZeitleiste from './ProtokollZeitleiste.svelte';

	/* Was die Leitung der Familie freigegeben hat (Entscheidung 0027). */
	let { kindId }: { kindId: string } = $props();
	let eintraege = $state.raw<ProtokollEintrag[]>();
	let weiter = $state.raw<Marke | null>(null);
	let absage = $state('');
	let holt = $state(false);
	const titel = {
		aktion: (id: string) => demo.aktionen.find((a) => a.id === id)?.titel,
		abzeichen: (id: string) =>
			demo.abzeichenKatalog.find((a) => a.id === id)?.titel.replaceAll('\u00ad', '')
	};
	async function laden(nach?: Marke) {
		holt = true;
		const e = await familienProtokollHolen(kindId, nach);
		holt = false;
		absage = absageText(e) ?? '';
		if (e.art !== 'ok') return;
		eintraege = [
			...(nach ? (eintraege ?? []) : []),
			...e.daten.eintraege.map((s) => alsEintrag(s, titel))
		];
		weiter = e.daten.weiter;
	}
	onMount(() => void laden());
</script>

<div aria-busy={holt}>
	{#if eintraege}
		<ProtokollZeitleiste
			zeilen={protokollBuendeln(eintraege)}
			proSeite={Number.MAX_SAFE_INTEGER}
			leerText="Noch keine Einträge."
		/>
	{/if}
	{#if absage}<p role="alert">{absage}</p>{/if}
	{#if weiter || (absage && !eintraege)}
		<Knopf disabled={holt} onclick={() => void laden(weiter ?? undefined)}
			>{weiter ? 'Ältere Einträge zeigen' : 'Noch einmal versuchen'}</Knopf
		>
	{/if}
</div>
