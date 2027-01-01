<script lang="ts">
	import { onDestroy } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import {
		fahrtenDemo,
		fahrtenLaden,
		fahrtLoeschen,
		fahrtSpeichern
	} from '#lib/demo/fahrten.svelte.ts';
	import { meineAnmeldungen } from '#lib/anmeldung.svelte.ts';
	import { meinKonto } from '#lib/demo/meinKonto.svelte.ts';
	import { FAHRT_GRENZEN as G, type Fahrt, type FahrtArt } from '#lib/fahrten.ts';
	import { mehrzahl } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import type { FahrtenStand } from '#lib/testraum/fahrten.ts';
	import { telefonGueltig } from '#lib/verwaltung/abholung.ts';

	/* Fahrgemeinschaften (Entscheidung 0050): nur für Familien, die angemeldet sind. */
	let { aktionId }: { aktionId: string } = $props();
	const uid = $props.id();

	let weg = false;
	onDestroy(() => (weg = true));
	let vomServer = $state<FahrtenStand | null>(null);
	const stand = $derived(geraet.echt ? vomServer : fahrtenDemo(aktionId));
	// Nach dem An- oder Abmelden gilt ein anderer Stand.
	const angemeldet = $derived(
		meineAnmeldungen(aktionId)
			.filter((k) => k.stand !== 'nicht')
			.map((k) => k.id)
			.join()
	);
	async function laden(id: string) {
		const neu = await fahrtenLaden(id);
		if (neu && !weg && id === aktionId) vomServer = neu;
	}
	$effect(() => {
		if (!geraet.echt) return;
		if (angemeldet) void laden(aktionId);
		else vomServer = null;
	});

	const eigene = $derived(stand?.fahrten.find((f) => f.kind));
	const titel = (f: Fahrt) =>
		f.art === 'biete'
			? `${f.name} nimmt ${f.plaetze} mit`
			: `${f.name} sucht ${mehrzahl(f.plaetze, 'Platz', 'Plätze')}`;

	let offen = $state(false);
	let gesendet = $state(false);
	let form = $state<{
		art: FahrtArt;
		plaetze: number | null;
		name: string;
		ort: string;
		telefon: string;
	}>({ art: 'biete', plaetze: 1, name: '', ort: '', telefon: '' });
	function oeffnen(art: FahrtArt) {
		const e = eigene;
		form = e
			? { art: e.art, plaetze: e.plaetze, name: e.name, ort: e.ort, telefon: e.telefon }
			: { art, plaetze: 1, name: meinKonto()?.name ?? '', ort: '', telefon: '' };
		gesendet = false;
		offen = true;
	}
	function pruefen() {
		gesendet = true;
		return !!form.name.trim() && telefonGueltig(form.telefon) && !!form.plaetze;
	}
	async function speichern() {
		const kind = eigene?.kind ?? stand?.darf[0];
		if (!kind) return 'Dafür muss zuerst jemand von euch angemeldet sein.';
		const fehler = await fahrtSpeichern(aktionId, kind, { ...form, plaetze: form.plaetze ?? 1 });
		if (fehler) return fehler;
		if (geraet.echt) await laden(aktionId);
	}
	async function loeschen() {
		if (!eigene) return;
		const fehler = await fahrtLoeschen(aktionId, eigene.kind);
		if (geraet.echt) await laden(aktionId);
		melden(fehler ?? 'Eintrag gelöscht.');
	}
</script>

{#if stand?.darf.length}
	<section class="karte" aria-labelledby="fahrt-{uid}">
		<h2 id="fahrt-{uid}"><Icon name="car" groesse={22} />Fahrgemeinschaft</h2>
		{#if stand.fahrten.length}
			<ul>
				{#each stand.fahrten as f, i (i)}
					<li>
						<span class="text">
							<strong>{titel(f)}</strong>
							{#if f.ort}<span class="leise">{f.ort}</span>{/if}
						</span>
						{#if f.kind}
							<span class="marke">Du</span>
							<MehrMenue
								bezeichnung="Dein Eintrag"
								eintraege={[
									{ text: 'Bearbeiten', icon: 'pencil', aktion: () => oeffnen(f.art) },
									{ text: 'Löschen', icon: 'trash', gefahr: true, aktion: () => void loeschen() }
								]}
							/>
						{:else}
							<a
								class="anruf"
								href="tel:{f.telefon.replace(/[^\d+]/g, '')}"
								aria-label="{f.name} anrufen: {f.telefon}"
								><Icon name="phone" groesse={18} /><span>{f.telefon}</span></a
							>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
		{#if !eigene}
			<div class="knoepfe">
				<Knopf onclick={() => oeffnen('biete')}>Platz anbieten</Knopf>
				<Knopf onclick={() => oeffnen('suche')}>Platz suchen</Knopf>
			</div>
		{/if}
	</section>
{/if}

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="car"
	titel={form.art === 'biete' ? 'Platz anbieten' : 'Platz suchen'}
	erklaerung="Das sehen nur angemeldete Familien. Nach der Aktion wird es gelöscht."
	bestaetigenText="Speichern"
	rueckmeldung="speichern"
	{pruefen}
	absenden={speichern}
	onbestaetigen={() => {}}
>
	<div class="felder">
		<Feld id="fahrt-plaetze-{uid}" label={form.art === 'biete' ? 'Freie Plätze' : 'Plätze'} pflicht>
			{#snippet children(a)}
				<Stepper {...a} min={1} max={G.plaetze} bezeichnung="Plätze" bind:wert={form.plaetze} />
			{/snippet}
		</Feld>
		<Feld
			id="fahrt-name-{uid}"
			label="Dein Name"
			pflicht
			fehler={gesendet && !form.name.trim() ? 'Wie heißt du?' : undefined}
		>
			{#snippet children(a)}
				<input {...a} type="text" maxlength={G.name} autocomplete="name" bind:value={form.name} />
			{/snippet}
		</Feld>
		<Feld
			id="fahrt-telefon-{uid}"
			label="Telefon"
			pflicht
			fehler={gesendet && !telefonGueltig(form.telefon)
				? 'Damit man sich ausmachen kann, wann und wo.'
				: undefined}
		>
			{#snippet children(a)}
				<input
					{...a}
					type="tel"
					maxlength={G.telefon}
					autocomplete="tel"
					bind:value={form.telefon}
				/>
			{/snippet}
		</Feld>
		<Feld id="fahrt-ort-{uid}" label="Abfahrt">
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={G.ort}
					autocomplete="off"
					placeholder="z. B. Kirchenplatz, 8:30"
					bind:value={form.ort}
				/>
			{/snippet}
		</Feld>
	</div>
</Bestaetigung>

<style>
	.karte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	h2,
	ul {
		margin: 0;
	}
	h2 {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-h3);
	}
	ul {
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 60px;
	}
	li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.text {
		display: grid;
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.marke {
		padding: 2px var(--abstand-3);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.anruf {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-2);
		min-width: 44px;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--text);
		font-size: var(--text-mittel);
		font-weight: 600;
		text-decoration: none;
	}
	@media (max-width: 480px) {
		.anruf span {
			display: none;
		}
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.felder {
		display: grid;
		gap: var(--abstand-3);
	}
</style>
