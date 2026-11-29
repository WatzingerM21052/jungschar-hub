<script lang="ts">
	import AbenteuerPass, { type PassAbzeichen } from '#lib/components/AbenteuerPass.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import PassWanderkarte from '#lib/components/pass/PassWanderkarte.svelte';
	import { familie } from '#lib/demo/familie.svelte.ts';
	import { abzeichenKatalog, dabeiSeit } from '#lib/demo/gruppen.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { passAnsicht, passAnsichtSetzen, type PassAnsicht } from '#lib/pass/ansicht.svelte.ts';

	/*
	 * Abenteuer-Pass je Kind (Spez. §3.4). Entwurfsrunde 30.11.: Geschwister
	 * über einen Umschalter statt nebeneinander (kein Vergleich auf einen
	 * Blick), Standard ist die Wanderkarte, das Pass-Heft ist die Alternative
	 * (auch in den Einstellungen).
	 */
	function pass(kindId: string): PassAbzeichen[] {
		return (demo.abzeichen[kindId] ?? []).flatMap((vergeben) => {
			const art = abzeichenKatalog.find((a) => a.id === vergeben.id);
			return art
				? [{ id: art.id, titel: art.titel, datum: vergeben.datum, wofuer: art.wofuer }]
				: [];
		});
	}

	/** Beitritt: eingetragen, sonst erstes Abzeichen, sonst Start des Jungscharjahrs. */
	function seit(kindId: string, liste: PassAbzeichen[]): string {
		if (dabeiSeit[kindId]) return dabeiSeit[kindId];
		const erstes = liste.map((a) => a.datum).sort()[0];
		if (erstes) return erstes;
		const jetzt = new Date();
		const jahr = jetzt.getMonth() >= 8 ? jetzt.getFullYear() : jetzt.getFullYear() - 1;
		return `${jahr}-09-01`;
	}

	let gewaehltId = $state<string | null>(null);
	const kind = $derived(
		familie.kinder.find((k) => k.id === gewaehltId) ?? familie.kinder[0] ?? null
	);
	const abzeichen = $derived(kind ? pass(kind.id) : []);
	const ansicht = $derived(passAnsicht());
	const ANSICHTEN: { id: PassAnsicht; titel: string }[] = [
		{ id: 'karte', titel: 'Wanderkarte' },
		{ id: 'heft', titel: 'Pass-Heft' }
	];
</script>

<svelte:head><title>Abenteuer-Pass · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Abenteuer-Pass"
	untertitel="Abzeichen gibt es für Erlebnisse, nicht für Fleißpunkte."
/>

{#if demo.rolle !== 'eltern' || !kind}
	<Leer titel="Kein Abenteuer-Pass" text="Den Pass gibt es für Kinder der Jungschar." />
{:else}
	<div class="leiste">
		{#if familie.kinder.length > 1}
			<div class="umschalter" role="group" aria-label="Pass von">
				{#each familie.kinder as k (k.id)}
					<button type="button" aria-pressed={k.id === kind.id} onclick={() => (gewaehltId = k.id)}>
						<span class="initiale" style:background={k.farbe} aria-hidden="true"
							>{k.vorname[0]}</span
						>
						{k.vorname}
					</button>
				{/each}
			</div>
		{/if}
		<div class="umschalter klein" role="group" aria-label="Ansicht">
			{#each ANSICHTEN as a (a.id)}
				<button
					type="button"
					aria-pressed={ansicht === a.id}
					onclick={() => passAnsichtSetzen(a.id)}>{a.titel}</button
				>
			{/each}
		</div>
	</div>

	<div class={['buehne', ansicht]}>
		{#key kind.id}
			{#if ansicht === 'karte'}
				<PassWanderkarte
					kind={kind.vorname}
					kindId={kind.id}
					seit={seit(kind.id, abzeichen)}
					{abzeichen}
				/>
			{:else}
				<AbenteuerPass kind={kind.vorname} {abzeichen} />
			{/if}
		{/key}
	</div>
{/if}

<style>
	.leiste {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2) var(--abstand-4);
		margin: var(--abstand-4) 0;
	}
	.umschalter {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 4px;
		padding: 4px;
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		box-shadow: inset 0 0 0 1px var(--farbe-linie);
	}
	.umschalter button {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4) 0 var(--abstand-2);
		border: 0;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text-leise);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			color 0.15s;
	}
	.umschalter.klein button {
		padding: 0 var(--abstand-4);
		font-size: var(--text-klein);
	}
	.umschalter button:hover {
		background: var(--farbe-petrol-50);
	}
	.umschalter button[aria-pressed='true'] {
		background: var(--navigation);
		color: #fff;
	}
	.umschalter button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.initiale {
		width: 30px;
		height: 30px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		color: #fff;
		font-size: 14px;
		box-shadow: 0 0 0 2px #fff;
	}
	.buehne.karte {
		max-width: 820px;
		margin: 0 auto;
	}
	.buehne.heft {
		max-width: 620px;
		margin: 0 auto;
	}
</style>
