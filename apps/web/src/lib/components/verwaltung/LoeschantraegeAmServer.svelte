<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import { absageText } from '#lib/testraum/kinder.ts';
	import { antragAblehnen, type Loeschantrag } from '#lib/testraum/papierkorb.ts';
	import { BEGRUENDUNG_MAX, begruendungFehler, tageText } from '#lib/verwaltung/fristen.ts';
	import KindLoeschenDialog from './KindLoeschenDialog.svelte';

	/* Löschanträge der Familien (Entscheidung 0034), der älteste zuerst. */
	let { antraege, laden }: { antraege: Loeschantrag[]; laden: () => Promise<void> } = $props();
	const uid = $props.id();
	const tag = (ms: number) => new Date(ms).toLocaleDateString('de-AT');

	let loeschen = $state<KindLoeschenDialog>();
	let antrag = $state.raw<Loeschantrag>();
	let ablehnenOffen = $state(false);
	let begruendung = $state('');
	let versucht = $state(false);
	const fehler = $derived(versucht ? begruendungFehler(begruendung) : undefined);
	function ablehnenOeffnen(a: Loeschantrag) {
		antrag = a;
		begruendung = '';
		versucht = false;
		ablehnenOffen = true;
	}
	async function ablehnen() {
		if (!antrag) return;
		const e = await antragAblehnen(antrag.id, begruendung);
		if (e.art !== 'ok') return absageText(e);
		melden('Abgelehnt. Die Familie sieht die Begründung.');
		await laden();
	}
</script>

{#if antraege.length}
	<section aria-labelledby="antraege-{uid}">
		<h2 id="antraege-{uid}">Löschanträge</h2>
		<ul>
			{#each antraege as a (a.id)}
				<li>
					<div class="text">
						<strong>{a.vorname} {a.nachname}</strong>
						<span class="info">{a.gruppen.join(', ') || 'ohne Gruppe'}</span>
						<span class="info"
							>{a.vonName ?? 'Die Familie'} verlangt die Löschung · {tag(a.am)}</span
						>
						<span class="marke" class:dringend={a.hoechstens <= 14}
							>{a.hoechstens
								? `noch ${tageText(a.hoechstens)} Zeit`
								: 'Frist vorbei, bitte gleich erledigen'}</span
						>
					</div>
					<div class="knoepfe">
						<Knopf
							variante="gefahr"
							aria-label="Löschen: {a.vorname} {a.nachname}"
							onclick={() => void loeschen?.oeffnen(a)}>Löschen</Knopf
						>
						<MehrMenue
							bezeichnung="Löschantrag {a.vorname} {a.nachname}"
							eintraege={[{ text: 'Ablehnen…', aktion: () => ablehnenOeffnen(a) }]}
						/>
					</div>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<KindLoeschenDialog bind:this={loeschen} onfertig={laden} />

<Bestaetigung
	bind:offen={ablehnenOffen}
	titel="Löschantrag ablehnen"
	bestaetigenText="Ablehnen"
	erklaerung="Das geht nur mit einem wichtigen Grund. Die Familie liest ihn beim Kind."
	pruefen={() => {
		versucht = true;
		return !begruendungFehler(begruendung);
	}}
	absenden={ablehnen}
>
	<Feld id="begruendung-{uid}" label="Begründung" pflicht {fehler}>
		{#snippet children(a)}
			<textarea {...a} rows="3" maxlength={BEGRUENDUNG_MAX} bind:value={begruendung}></textarea>
		{/snippet}
	</Feld>
</Bestaetigung>

<style>
	section {
		max-width: 760px;
		margin-bottom: var(--abstand-5);
	}
	h2 {
		margin: 0 0 var(--abstand-2);
		font-size: var(--text-h3);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3);
		background: var(--flaeche);
		border-radius: var(--radius-mittel);
	}
	.text {
		flex: 1 1 220px;
		min-width: 0;
		display: grid;
		justify-items: start;
		gap: var(--abstand-1);
		overflow-wrap: anywhere;
	}
	.info {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.marke {
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.marke.dringend {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.knoepfe {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin-left: auto;
	}
</style>
