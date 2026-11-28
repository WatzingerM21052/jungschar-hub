<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { ichBinUrsprung, uebergabeZustimmen } from '#lib/demo/uebergabeAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Uebergabeantrag } from '#lib/verwaltung/modell.ts';

	/*
	 * „Jetzt zustimmen…“ zu einem offenen Antrag auf Admin-Übergabe (Paket 7c,
	 * Entscheidung 30.10.): Nur Ursprungs-Admins, mit Passwort. Die Zielperson
	 * wird sofort Admin, ohne die 14 Tage abzuwarten. Für alle anderen rendert
	 * die Komponente nichts.
	 */
	let { antrag, stichtag }: { antrag: Uebergabeantrag; stichtag: string } = $props();

	const uid = $props.id();
	const ziel = $derived(demo.personen.find((p) => p.id === antrag.zielId)?.name ?? 'eine Person');
	let offen = $state(false);
	let passwort = $state('');
	let versucht = $state(false);
	const fehler = $derived(versucht && !passwort ? 'Bitte gib dein Passwort ein.' : undefined);

	function oeffnen() {
		passwort = '';
		versucht = false;
		offen = true;
	}

	function pruefen(): boolean {
		versucht = true;
		if (passwort) return true;
		document.getElementById(`zustimmen-passwort-${uid}`)?.focus();
		return false;
	}

	function zustimmen() {
		// Vorher festhalten: Danach ist der Antrag erledigt, der Aufrufer baut
		// diese Komponente ab.
		const id = antrag.id;
		const name = ziel;
		const ok = uebergabeZustimmen(id, passwort, stichtag);
		passwort = '';
		if (ok) melden(`Zugestimmt. ${name} ist jetzt zusätzlich Admin.`);
		else melden('Das war nicht möglich.');
	}
</script>

{#if ichBinUrsprung()}
	<Knopf onclick={oeffnen}>Jetzt zustimmen…</Knopf>

	<Bestaetigung
		bind:offen
		rueckmeldung="einwilligen"
		titel="Dem Antrag jetzt zustimmen?"
		bestaetigenText="Zustimmen"
		{pruefen}
		onbestaetigen={zustimmen}
	>
		<div class="felder">
			<p>{ziel} wird sofort zusätzlich Admin, ohne die 14 Tage abzuwarten.</p>
			<Feld
				id="zustimmen-passwort-{uid}"
				label="Dein Passwort"
				hilfe="Testversion: Jedes Passwort wird angenommen."
				pflicht
				{fehler}
			>
				{#snippet children(a)}
					<input {...a} type="password" autocomplete="current-password" bind:value={passwort} />
				{/snippet}
			</Feld>
		</div>
	</Bestaetigung>
{/if}

<style>
	.felder {
		display: grid;
		gap: var(--abstand-3);
	}
	p {
		margin: 0;
	}
</style>
