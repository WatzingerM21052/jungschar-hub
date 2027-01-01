<script lang="ts">
	import { onMount } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import {
		BEITRAG_GRENZEN as G,
		dingAusEingabe,
		zugesagt,
		type AktionDing,
		type Beitrag
	} from '#lib/aktionBeitraege.ts';
	import { meineAnmeldungen } from '#lib/anmeldung.svelte.ts';
	import {
		beitraegeVon,
		beitragAendern,
		bringtKind,
		dingLoeschen,
		dingSpeichern
	} from '#lib/demo/aktionBeitraege.svelte.ts';
	import type { AktionDetail } from '#lib/demo/aktionen.ts';
	import { darfAktionenPflegen } from '#lib/demo/aktionPflege.svelte.ts';
	import { demo, demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { listeHolen } from '#lib/testraum/aktionen.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { name } from '#lib/testraum/kinder.ts';

	/*
	 * Mitbringliste (Entscheidung 0049): Familien sehen, was noch fehlt, und sagen
	 * mit einem Tipp zu. Wer was bringt, sieht nur die Leitung.
	 */
	let {
		aktion,
		leitung = false
	}: { aktion: AktionDetail; /** Darf die Namen sehen. */ leitung?: boolean } = $props();
	const uid = $props.id();
	const darf = $derived(darfAktionenPflegen());
	const dinge = $derived(aktion.beitraege ?? []);
	const alle = $derived(beitraegeVon(aktion.id));
	const vorbei = $derived(aktion.ende.slice(0, 10) < tagSchluessel(demoJetzt()));
	const eigene = $derived(meineAnmeldungen(aktion.id));
	const angemeldet = $derived(eigene.some((k) => k.stand !== 'nicht'));
	const meine = (ding: string) =>
		alle.find((b) => b.ding === ding && b.kind === bringtKind(aktion.id, ding))?.menge ?? 0;

	/** Namen für die Leitung, im echten Konto nur von Kindern, die sie leitet. */
	let geladen = $state<{ beitraege: Beitrag[]; namen: Map<string, string> }>();
	onMount(async () => {
		if (!geraet.echt || !leitung) return;
		const e = await listeHolen(aktion.id);
		if (e.art === 'ok')
			geladen = {
				beitraege: e.daten.beitraege ?? [],
				namen: new Map(e.daten.kinder.map((k) => [k.kind, name(k)]))
			};
	});
	function werBringt(ding: string): string {
		if (!leitung) return '';
		const liste = (geraet.echt ? (geladen?.beitraege ?? []) : alle).filter((b) => b.ding === ding);
		const namen = liste.map((b) => {
			const kind = demo.kinder.find((k) => k.id === b.kind);
			const wer = geraet.echt ? geladen?.namen.get(b.kind) : kind?.vorname;
			return `${wer ?? 'Jemand'}${b.menge > 1 ? ` (${b.menge})` : ''}`;
		});
		const rest = zugesagt(alle, ding) - zugesagt(liste, ding);
		return [...namen, ...(geladen && rest > 0 ? [`${rest} von anderen Gruppen`] : [])].join(', ');
	}

	let laeuft = $state(false);
	async function aendern(ding: string, um: 1 | -1) {
		if (laeuft) return;
		laeuft = true;
		const fehler = await beitragAendern(aktion.id, ding, um);
		laeuft = false;
		if (fehler) melden(fehler);
	}

	let offen = $state(false);
	let bearbeitet = $state<string>();
	let form = $state<{ was: string; anzahl: number | null }>({ was: '', anzahl: 1 });
	let gesendet = $state(false);
	function oeffnen(d?: AktionDing) {
		bearbeitet = d?.id;
		form = { was: d?.was ?? '', anzahl: d?.anzahl ?? 1 };
		gesendet = false;
		offen = true;
	}
	function pruefen() {
		gesendet = true;
		return !!dingAusEingabe('x', form) && dingSpeichern(aktion.id, form, bearbeitet);
	}
	function loeschen(d: AktionDing) {
		const zurueck = dingLoeschen(aktion.id, d.id);
		if (zurueck) melden(`„${d.was}“ gelöscht.`, { rueckgaengig: zurueck });
	}
</script>

{#if dinge.length || darf}
	<section class="karte" aria-labelledby="bringt-{uid}">
		<div class="kopf">
			<h2 id="bringt-{uid}">Wer bringt was?</h2>
			{#if darf && dinge.length < G.dinge}
				<Knopf onclick={() => oeffnen()}><Icon name="plus" groesse={18} />Dazu</Knopf>
			{/if}
		</div>
		{#if dinge.length}
			<ul>
				{#each dinge as d (d.id)}
					{@const da = Math.min(d.anzahl, zugesagt(alle, d.id))}
					{@const ich = meine(d.id)}
					{@const wer = werBringt(d.id)}
					<li class:voll={da === d.anzahl}>
						<span class="stand" aria-hidden="true">
							{#if da === d.anzahl}<Icon name="check" groesse={18} />{:else}{da}/{d.anzahl}{/if}
						</span>
						<span class="text">
							<strong>{d.was}</strong>
							<span class="leise"
								>{da === d.anzahl ? 'Alles da' : `Noch ${d.anzahl - da} gesucht`}{wer
									? ` · ${wer}`
									: ''}</span
							>
						</span>
						{#if angemeldet && !vorbei}
							{#if ich}
								<span class="menge" role="group" aria-label="{d.was}: Du bringst {ich}">
									<button
										type="button"
										aria-label="Weniger: {d.was}"
										disabled={laeuft}
										onclick={() => void aendern(d.id, -1)}>−</button
									>
									<strong>{ich}</strong>
									<button
										type="button"
										aria-label="Mehr: {d.was}"
										disabled={laeuft || da === d.anzahl}
										onclick={() => void aendern(d.id, 1)}>+</button
									>
								</span>
							{:else if da < d.anzahl}
								<Knopf
									aria-label="Ich bringe: {d.was}"
									disabled={laeuft}
									onclick={() => void aendern(d.id, 1)}>Bringe ich</Knopf
								>
							{/if}
						{/if}
						{#if darf}
							<MehrMenue
								bezeichnung={d.was}
								eintraege={[
									{ text: 'Bearbeiten', icon: 'pencil', aktion: () => oeffnen(d) },
									{ text: 'Löschen', icon: 'trash', gefahr: true, aktion: () => loeschen(d) }
								]}
							/>
						{/if}
					</li>
				{/each}
			</ul>
			{#if eigene.length && !angemeldet && !vorbei}
				<p class="leise">Nach der Anmeldung könnt ihr zusagen.</p>
			{/if}
		{:else}
			<p class="leise">Braucht ihr Kuchen, Getränke oder Werkzeug? Familien sagen hier zu.</p>
		{/if}
	</section>
{/if}

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="check"
	titel={bearbeitet ? 'Eintrag ändern' : 'Was braucht ihr?'}
	bestaetigenText="Speichern"
	rueckmeldung="speichern"
	{pruefen}
	onbestaetigen={() => {}}
>
	<div class="felder">
		<Feld
			id="ding-was-{uid}"
			label="Was"
			pflicht
			fehler={gesendet && !form.was.trim() ? 'Was soll jemand mitbringen?' : undefined}
		>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					maxlength={G.was}
					autocomplete="off"
					placeholder="z. B. Kuchen"
					bind:value={form.was}
				/>
			{/snippet}
		</Feld>
		<Feld id="ding-anzahl-{uid}" label="Wie oft">
			{#snippet children(a)}
				<Stepper {...a} min={1} max={G.anzahl} bezeichnung="Wie oft" bind:wert={form.anzahl} />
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
	p,
	ul {
		margin: 0;
	}
	h2 {
		font-size: var(--text-h3);
	}
	ul {
		padding: 0;
		list-style: none;
	}
	.kopf {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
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
	.stand {
		display: grid;
		flex: none;
		place-items: center;
		min-width: 44px;
		height: 32px;
		border-radius: var(--radius-pille);
		background: var(--hinweis-flaeche);
		color: var(--text);
		font-size: var(--text-mittel);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.voll .stand {
		background: var(--erfolg-flaeche);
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
	.menge {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
	}
	.menge button {
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text);
		font: inherit;
		font-size: var(--text-h3);
		cursor: pointer;
	}
	.menge button:disabled {
		cursor: default;
		opacity: 0.4;
	}
	.menge button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.felder {
		display: grid;
		gap: var(--abstand-3);
	}
</style>
