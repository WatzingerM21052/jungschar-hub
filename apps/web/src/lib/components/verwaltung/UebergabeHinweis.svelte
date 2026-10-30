<script module lang="ts">
	/*
	 * Anträge, deren Hinweis schon einmal als `role="alert"` erschienen ist
	 * (je Tab). Kommt man später wieder in den Leitungsraum, steht der Hinweis
	 * weiter gut sichtbar da, wird aber nicht erneut vorgelesen.
	 */
	const angekuendigt: string[] = [];
</script>

<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import UebergabeZustimmen from '#lib/components/verwaltung/UebergabeZustimmen.svelte';
	import { uebergabeWidersprechen } from '#lib/demo/uebergabeAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Uebergabeantrag } from '#lib/verwaltung/modell.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';
	import { vollzugAm } from '#lib/verwaltung/uebergabe.ts';

	/*
	 * Großer Hinweis oben im Leitungsraum für Admins, solange ein Antrag auf
	 * Admin-Übergabe läuft (Spez. §1.2, Paket 7). Der Aufrufer zeigt ihn nur
	 * einem Admin und nur bei einem laufenden Antrag (`{#key antrag.id}`).
	 */
	let { antrag, stichtag }: { antrag: Uebergabeantrag; stichtag: string } = $props();

	// Nur beim ersten Erscheinen dieses Antrags als Alarm, nicht bei jedem Rendern.
	// svelte-ignore state_referenced_locally
	const alsAlarm = !angekuendigt.includes(antrag.id);
	// svelte-ignore state_referenced_locally
	if (alsAlarm) angekuendigt.push(antrag.id);

	const uid = $props.id();
	const ziel = $derived(demo.personen.find((p) => p.id === antrag.zielId)?.name ?? 'eine Person');
	let offen = $state(false);

	function widersprechen() {
		// Name vorher festhalten: Nach dem Widerspruch baut der Aufrufer den
		// Hinweis ab, `antrag` ist dann schon weg.
		const name = ziel;
		if (uebergabeWidersprechen(antrag.id, stichtag))
			melden(`Widersprochen. ${name} wird nicht Admin.`);
		else melden('Das war nicht möglich.');
	}
</script>

<section class="uebergabe" role={alsAlarm ? 'alert' : undefined} aria-labelledby="titel-{uid}">
	<h2 id="titel-{uid}">Antrag auf Admin-Übergabe</h2>
	<p>
		{antrag.vonName} und {antrag.bestaetigtVonName} haben beantragt, dass {ziel} zusätzlich Admin wird.
		Wenn du nicht widersprichst, passiert das am {datumText(vollzugAm(antrag))}.
	</p>
	<div class="knoepfe">
		<UebergabeZustimmen {antrag} {stichtag} />
		<Knopf variante="gefahr" onclick={() => (offen = true)}>Widersprechen</Knopf>
	</div>
</section>

<Bestaetigung
	bind:offen
	titel="Dem Antrag widersprechen?"
	bestaetigenText="Widersprechen"
	gefaehrlich
	onbestaetigen={widersprechen}
>
	{ziel} wird nicht zusätzlich Admin. {antrag.vonName} und {antrag.bestaetigtVonName} können danach 90
	Tage lang keinen neuen Antrag gemeinsam stellen.
</Bestaetigung>

<style>
	.uebergabe {
		display: grid;
		gap: 10px;
		margin: 4px 0 18px;
		padding: 16px 18px;
		border-radius: 22px;
		border: 2px solid var(--farbe-warnung);
		background: var(--warnung-flaeche);
	}
	h2 {
		margin: 0;
		font-size: 19px;
	}
	p {
		margin: 0;
		font-size: 16px;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
</style>
