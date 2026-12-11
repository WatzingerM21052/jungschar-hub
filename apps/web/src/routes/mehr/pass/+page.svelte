<script lang="ts">
	import AbenteuerPass, { type PassAbzeichen } from '#lib/components/AbenteuerPass.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import PassWanderkarte from '#lib/components/pass/PassWanderkarte.svelte';
	import { eingetragenSeit, familie, seitFuer } from '#lib/demo/familie.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { dabeiSeitVon } from '#lib/meinkind/ausweis.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import type { IconName } from '#lib/icons.ts';
	import { passAnsicht, passAnsichtSetzen, type PassAnsicht } from '#lib/pass/ansicht.svelte.ts';

	const ANSICHTEN: { id: PassAnsicht; titel: string; icon: IconName }[] = [
		{ id: 'karte', titel: 'Wanderkarte', icon: 'map-pin' },
		{ id: 'heft', titel: 'Pass-Heft', icon: 'book-open' }
	];

	/*
	 * Abenteuer-Pass je Kind (Spez. §3.4). Entwurfsrunde 30.11.: Geschwister
	 * über einen Umschalter statt nebeneinander (kein Vergleich auf einen
	 * Blick), Standard ist die Wanderkarte, das Pass-Heft ist die Alternative.
	 * Die Ansicht wählt man seit dem Struktur-Audit 30.11. (Nr. 4) direkt hier,
	 * nicht mehr in den Einstellungen; sie gilt für dieses Gerät.
	 */
	function pass(kindId: string): PassAbzeichen[] {
		return (demo.abzeichen[kindId] ?? []).flatMap((vergeben) => {
			// Auch aus dem Katalog gelöschte Abzeichen bleiben im Pass (User 30.11.).
			const art = demo.abzeichenKatalog.find((a) => a.id === vergeben.id);
			return art
				? [
						{
							id: art.id,
							titel: art.titel,
							datum: vergeben.datum,
							wofuer: art.wofuer,
							motiv: art.motiv
						}
					]
				: [];
		});
	}

	/** Beitritt: eingetragen, sonst erstes Abzeichen, sonst Start des Jungscharjahrs. */
	function seit(kindId: string, liste: PassAbzeichen[]): string {
		return dabeiSeitVon(
			eingetragenSeit(kindId),
			liste.map((a) => a.datum),
			demoStichtag(tagSchluessel(new Date()))
		);
	}

	let gewaehltId = $state<string | null>(null);
	const kind = $derived(
		familie.kinder.find((k) => k.id === gewaehltId) ?? familie.kinder[0] ?? null
	);
	const abzeichen = $derived(kind ? pass(kind.id) : []);
	const ansicht = $derived(passAnsicht());
</script>

<svelte:head><title>Abenteuer-Pass · Jungschar-Hub</title></svelte:head>

<div class="spalte">
	<SeitenKopf
		titel="Abenteuer-Pass"
		untertitel="Abzeichen gibt es für Erlebnisse, nicht für Fleißpunkte."
	/>
</div>

{#if demo.rolle !== 'eltern' || !kind}
	<Leer titel="Kein Abenteuer-Pass" text="Den Pass gibt es für Kinder der Jungschar." />
{:else}
	<div class="leiste spalte">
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
		<div class="umschalter ansicht" role="group" aria-label="Ansicht des Passes">
			{#each ANSICHTEN as a (a.id)}
				<button
					type="button"
					aria-pressed={ansicht === a.id}
					onclick={() => passAnsichtSetzen(a.id)}
				>
					<Icon name={a.icon} groesse={18} />
					{a.titel}
				</button>
			{/each}
		</div>
	</div>

	<div class={['buehne', ansicht, { 'volle-breite': ansicht === 'karte' }]}>
		{#key kind.id}
			{#if ansicht === 'karte'}
				<PassWanderkarte
					kind={kind.vorname}
					kindId={kind.id}
					seit={seit(kind.id, abzeichen)}
					angaben={seitFuer(
						kind.id,
						abzeichen.map((a) => a.datum),
						demoStichtag(tagSchluessel(new Date()))
					)}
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
	.ansicht {
		margin-left: auto;
	}
	.ansicht button {
		padding: 0 var(--abstand-4) 0 var(--abstand-3);
	}
	.umschalter button:hover {
		background: var(--flaeche-zart);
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
	/* Die Wanderkarte reicht über die ganze Fläche, der Rest bleibt in der Spalte. */
	.spalte {
		box-sizing: border-box;
		width: min(100%, 1360px);
		margin-inline: auto;
	}
	.buehne.karte {
		margin-inline: calc(-1 * var(--inhalt-rand, 16px));
	}
	.buehne.heft {
		max-width: 620px;
		margin: 0 auto;
	}
</style>
