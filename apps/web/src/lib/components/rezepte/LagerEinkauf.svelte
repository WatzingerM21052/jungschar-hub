<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import RezeptBild from '#lib/components/rezepte/RezeptBild.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
	import { mengeText } from '#lib/demo/lagerorga.ts';
	import { einkaufRezeptDazu, lagerPortionen } from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import { rezeptGeplantIn } from '#lib/demo/rezepteAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Rezept } from '#lib/demo/rezepte.ts';

	/*
	 * „Auf Lager-Einkauf“ (E2c): Zutaten für N Personen als eigene Posten in die
	 * Einkaufsliste eines Lagers, etwa für ein Fest. Ist das Rezept dort schon
	 * im Essensplan, steht es bereits auf der Liste: dann ein Hinweis.
	 */
	let {
		offen = $bindable(false),
		rezept,
		personenStart
	}: { offen?: boolean; rezept: Rezept | null; personenStart: number } = $props();
	const uid = $props.id();

	const lager = $derived(alleAktionen().filter((a) => a.art === 'lager' && a.id in demo.lagerorga));
	let lagerId = $state('');
	let personen = $state(10);
	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			lagerId = lager[0]?.id ?? '';
			personen = personenStart;
		}
		warOffen = offen;
	});
	const geplant = $derived(
		rezept ? rezeptGeplantIn(rezept.id).filter((g) => g.aktionId === lagerId).length : 0
	);
	const lagerName = $derived(lager.find((a) => a.id === lagerId)?.titel ?? '');
	const lagerZahl = $derived(lagerId ? lagerPortionen(lagerId) : 0);
	const schnell = $derived(
		[
			...(lagerZahl ? [{ n: lagerZahl, text: 'Lager' }] : []),
			{ n: 10, text: '' },
			{ n: 25, text: '' },
			{ n: 50, text: '' }
		].filter((x, i, alle) => alle.findIndex((y) => y.n === x.n) === i)
	);
	// Vorschau: genau das, was auf die Liste kommt (ohne „nach Bedarf“).
	const posten = $derived(
		rezept
			? rezept.zutaten
					.filter((z) => z.menge > 0)
					.map((z) => ({ name: z.name, menge: mengeText(z.menge * personen, z.einheit) }))
			: []
	);
	const nachBedarf = $derived(rezept ? rezept.zutaten.filter((z) => !(z.menge > 0)).length : 0);

	function dazu() {
		if (!rezept || !lagerId) return;
		const r = einkaufRezeptDazu(lagerId, rezept.id, personen);
		if (!r) {
			melden('Nichts dazugekommen: Die Liste ist voll oder alle Zutaten sind „nach Bedarf“.');
			return;
		}
		melden(`${r.anzahl} Posten auf der Einkaufsliste von „${lagerName}“.`, {
			rueckgaengig: r.umkehr
		});
	}
</script>

<Bestaetigung
	bind:offen
	groesse="klein"
	icon="clipboard-list"
	titel="Auf Lager-Einkauf"
	erklaerung="Die Zutaten kommen als eigene Posten auf die Einkaufsliste."
	bestaetigenText="Auf die Liste"
	pruefen={() => !!lagerId}
	onbestaetigen={dazu}
>
	{#if lager.length === 0}
		<p>Es gibt noch kein Lager mit Organisation.</p>
	{:else}
		<div class="form">
			{#if rezept}
				<div class="kopf">
					<span class="bild"><RezeptBild {rezept} form="mini" /></span>
					<span class="kopf-text">
						<b>{rezept.name}</b>
						<span class="leise"
							>{posten.length}
							{posten.length === 1 ? 'Zutat' : 'Zutaten'} für die Liste</span
						>
					</span>
				</div>
			{/if}
			{#if geplant}
				<InfoBox art="auskunft" titel="Schon {geplant}-mal im Essensplan">
					Die Zutaten dafür stehen schon auf der Einkaufsliste. Nur für zusätzliche Portionen
					dazugeben.
				</InfoBox>
			{/if}
			{#if lager.length > 1}
				<div class="zeile">
					<label class="etikett" for="{uid}-lager">Lager</label>
					<Klappwahl
						id="{uid}-lager"
						art="feld"
						wert={lagerId}
						optionen={lager.map((a) => ({ wert: a.id, text: a.titel }))}
						onwahl={(w) => {
							lagerId = w;
							personen = lagerPortionen(w) || personen;
						}}
					/>
				</div>
			{:else}
				<p class="lager-fest">
					<Icon name="aktionen" groesse={16} /> Für <b>{lagerName}</b>
				</p>
			{/if}
			<div class="zeile">
				<label class="etikett" for="{uid}-personen">Für wie viele?</label>
				<span class="personen">
					<Stepper
						id="{uid}-personen"
						bezeichnung="Personen"
						min={1}
						max={500}
						bind:wert={() => personen, (v) => (personen = v ?? 1)}
					/>
					Personen
				</span>
				<div class="schnell" role="group" aria-label="Schnell wählen">
					{#each schnell as x (x.n)}
						<button
							type="button"
							class="schnellwahl"
							aria-pressed={personen === x.n}
							onclick={() => (personen = x.n)}
							>{x.n}{#if x.text}&nbsp;· {x.text}{/if}</button
						>
					{/each}
				</div>
			</div>
			{#if posten.length}
				<div class="vorschau">
					<p class="etikett klein">Kommt auf die Liste</p>
					<ul>
						{#each posten as z, i (i)}
							<li><span class="menge">{z.menge}</span> <span>{z.name}</span></li>
						{/each}
					</ul>
					{#if nachBedarf}
						<p class="leise">
							{nachBedarf}
							{nachBedarf === 1 ? 'Zutat' : 'Zutaten'} „nach Bedarf“ bleiben weg.
						</p>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</Bestaetigung>

<style>
	.form {
		display: grid;
		gap: var(--abstand-3);
	}
	.kopf {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 8px;
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--akzent) 6%, var(--flaeche));
	}
	.bild {
		flex: none;
		width: 64px;
		height: 48px;
		border-radius: 10px;
		overflow: hidden;
	}
	.bild :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.kopf-text {
		display: grid;
		min-width: 0;
	}
	.kopf-text b {
		overflow-wrap: anywhere;
	}
	.zeile {
		display: grid;
		gap: 8px;
	}
	.etikett {
		font-weight: 700;
	}
	.etikett.klein {
		margin: 0 0 4px;
		color: var(--text-leise);
		font-size: var(--text-etikett);
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	.lager-fest {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0;
		font-size: var(--text-mittel);
	}
	.personen {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-weight: 700;
	}
	.schnell {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.schnellwahl {
		min-height: 32px;
		padding: 0 12px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.18s ease,
			border-color 0.18s ease,
			color 0.18s ease;
	}
	.schnellwahl:hover {
		border-color: var(--akzent);
	}
	.schnellwahl[aria-pressed='true'] {
		border-color: var(--akzent);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.vorschau ul {
		list-style: none;
		margin: 0;
		padding: 0;
		max-height: 30vh;
		overflow: auto;
	}
	.vorschau li {
		display: grid;
		grid-template-columns: 88px minmax(0, 1fr);
		gap: 10px;
		padding: 7px 0;
		border-bottom: 1px solid color-mix(in srgb, var(--farbe-linie) 70%, transparent);
		font-size: var(--text-mittel);
	}
	.menge {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.vorschau .leise {
		margin-top: 6px;
	}
</style>
