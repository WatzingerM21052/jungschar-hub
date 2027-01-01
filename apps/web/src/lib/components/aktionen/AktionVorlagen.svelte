<script lang="ts">
	import { zeitraumText } from '#lib/aktionDatum.ts';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import WahlKnopf from '#lib/components/formular/WahlKnopf.svelte';
	import type { SaisonVorlage } from '#lib/aktionTeams.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';

	/* Startwahl einer neuen Aktion: Werte einer anderen übernehmen. */
	let {
		fruehere,
		saison = [],
		onwahl,
		onsaison
	}: {
		/** Die neuesten zuerst. */
		fruehere: readonly AktionDetail[];
		/** Fertige Vorlagen, die gerade in die Zeit passen. */
		saison?: readonly SaisonVorlage[];
		onwahl: (a: AktionDetail) => void;
		onsaison?: (v: SaisonVorlage) => void;
	} = $props();

	const uid = $props.id();
	const GLEICH = 3;
</script>

{#if saison.length}
	<section aria-labelledby="saison-{uid}">
		<h3 id="saison-{uid}">Bald dran</h3>
		{#each saison as v (v.id)}
			<WahlKnopf
				icon="sparkles"
				titel={v.titel}
				text={zeitraumText({
					beginn: `${v.werte.vonTag}T${v.werte.vonZeit}`,
					ende: `${v.werte.bisTag}T${v.werte.bisZeit}`
				})}
				onclick={() => onsaison?.(v)}
			/>
		{/each}
	</section>
{/if}
{#if fruehere.length}
	<section aria-labelledby="frueher-{uid}">
		<h3 id="frueher-{uid}">Von einer anderen Aktion</h3>
		<p>Übernimmt alles außer den Terminen.</p>
		{#each fruehere.slice(0, GLEICH) as a (a.id)}
			<WahlKnopf icon="copy" titel={a.titel} text={zeitraumText(a)} onclick={() => onwahl(a)} />
		{/each}
		{#if fruehere.length > GLEICH}
			<Klappwahl
				art="feld"
				aria-label="Weitere Aktionen"
				platzhalter="Weitere Aktionen"
				wert=""
				optionen={fruehere
					.slice(GLEICH)
					.map((a) => ({ wert: a.id, text: `${a.titel} (${a.beginn.slice(0, 4)})` }))}
				onwahl={(id) => {
					const a = fruehere.find((x) => x.id === id);
					if (a) onwahl(a);
				}}
			/>
		{/if}
	</section>
{/if}

<style>
	section {
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
		margin-top: var(--abstand-3);
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-h3);
		font-weight: 700;
	}
	p {
		margin: 0 0 var(--abstand-1);
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
</style>
