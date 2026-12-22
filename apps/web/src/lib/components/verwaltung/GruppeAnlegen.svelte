<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import GruppeFelder from '#lib/components/gruppe/GruppeFelder.svelte';
	import { gruppeAnlegen } from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { gruppeEingabeFehler } from '#lib/verwaltung/gruppen.ts';

	/*
	 * Hauptaktion im Teil „Gruppen“ der Verwaltung (Paket 5a): eine neue Gruppe
	 * mit Name, Symbol und Altersbereich. Dieselbe Prüfung wie beim Bearbeiten.
	 * Die neue Gruppe hat noch keine Leitung.
	 */
	const uid = $props.id();
	let offen = $state(false);
	let name = $state('');
	let symbol = $state('');
	let alterVon = $state<number | null>(null);
	let alterBis = $state<number | null>(null);
	let versucht = $state(false);

	const fehler = $derived(
		versucht ? gruppeEingabeFehler({ name, symbol, alterVon, alterBis }) : {}
	);

	function oeffnen() {
		name = '';
		symbol = '';
		alterVon = null;
		alterBis = null;
		versucht = false;
		offen = true;
	}

	function pruefen(): boolean {
		versucht = true;
		const f = gruppeEingabeFehler({ name, symbol, alterVon, alterBis });
		const erstes = f.name ? 'name' : f.symbol ? 'symbol' : f.alter ? 'von' : undefined;
		if (!erstes) return true;
		document.getElementById(`${erstes}-${uid}`)?.focus();
		return false;
	}

	function anlegen() {
		const n = name.trim();
		if (gruppeAnlegen({ name, symbol, alterVon, alterBis })) melden(`Gruppe ${n} angelegt.`);
		else melden('Das war nicht möglich.');
	}
</script>

<Knopf variante="haupt" onclick={oeffnen}><Icon name="plus" groesse={18} /> Gruppe anlegen</Knopf>

<Bestaetigung
	bind:offen
	rueckmeldung="gruenden"
	titel="Gruppe anlegen"
	bestaetigenText="Anlegen"
	{pruefen}
	onbestaetigen={anlegen}
>
	<GruppeFelder {uid} bind:name bind:symbol bind:alterVon bind:alterBis {fehler} />
</Bestaetigung>
