<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import GruppeFelder from '#lib/components/gruppe/GruppeFelder.svelte';
	import { gruppeBearbeiten } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { gruppeEingabeFehler } from '#lib/verwaltung/gruppen.ts';
	import type { Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';

	/*
	 * Gruppe bearbeiten: Name, Symbol und Altersbereich. Dieselbe Prüfung wie im
	 * Zustand (`gruppeEingabeFehler`), Fehler erst nach dem ersten Speichern.
	 * Mit `knopf={false}` ohne eigenen Knopf (z. B. aus einem ⋯-Menü in der
	 * Verwaltung), dann öffnet der Aufrufer über `bind:offen`.
	 */
	let {
		gruppe,
		knopf = true,
		offen = $bindable(false)
	}: { gruppe: Verwaltungsgruppe; knopf?: boolean; offen?: boolean } = $props();

	const uid = $props.id();
	let name = $state('');
	let symbol = $state('');
	let alterVon = $state<number | null>(null);
	let alterBis = $state<number | null>(null);
	let versucht = $state(false);

	const fehler = $derived(
		versucht ? gruppeEingabeFehler({ name, symbol, alterVon, alterBis }) : {}
	);

	// Beim Öffnen (Übergang geschlossen → offen) die Werte der Gruppe übernehmen.
	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			name = gruppe.name;
			symbol = gruppe.symbol ?? '';
			alterVon = gruppe.alterVon;
			alterBis = gruppe.alterBis;
			versucht = false;
		}
		warOffen = offen;
	});

	function pruefen(): boolean {
		versucht = true;
		const f = gruppeEingabeFehler({ name, symbol, alterVon, alterBis });
		const erstes = f.name ? 'name' : f.symbol ? 'symbol' : f.alter ? 'von' : undefined;
		if (!erstes) return true;
		document.getElementById(`${erstes}-${uid}`)?.focus();
		return false;
	}

	function speichern() {
		if (gruppeBearbeiten(gruppe.id, { name, symbol, alterVon, alterBis }))
			melden('Gruppe gespeichert.');
	}
</script>

{#if knopf}<Knopf onclick={() => (offen = true)}>Gruppe bearbeiten</Knopf>{/if}

<Bestaetigung
	bind:offen
	rueckmeldung="speichern"
	titel="Gruppe bearbeiten"
	bestaetigenText="Speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<GruppeFelder {uid} bind:name bind:symbol bind:alterVon bind:alterBis {fehler} />
</Bestaetigung>
