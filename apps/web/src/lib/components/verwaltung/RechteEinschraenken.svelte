<script lang="ts">
	import { untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import { rechteSetzen } from '#lib/demo/rechteAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Person } from '#lib/verwaltung/modell.ts';
	import RechteSchalter, { entzogenAus, erlaubtAus } from './RechteSchalter.svelte';

	/*
	 * „Rechte einschränken…“ (Paket 5b Task 6, Spez. §1, Entscheidung 23.10.):
	 * Nur der Admin nimmt einer GL einzelne Aktionen weg. Je Recht ein Schalter,
	 * „an“ heißt: Die Person darf das. Ansehen bleibt immer erlaubt. Die
	 * Schalter werden bei jedem Öffnen aus `person.eingeschraenkt` neu gesetzt,
	 * damit nichts aus einem abgebrochenen Versuch stehen bleibt.
	 */
	let { person, offen = $bindable(false) }: { person: Person; offen?: boolean } = $props();

	let erlaubt = $state(erlaubtAus());

	$effect(() => {
		if (offen) untrack(() => (erlaubt = erlaubtAus(person.eingeschraenkt)));
	});

	function speichern() {
		const entzogen = entzogenAus(erlaubt);
		const vorher = person.eingeschraenkt ?? [];
		const gleich = entzogen.length === vorher.length && entzogen.every((r) => vorher.includes(r));
		// Ohne Änderung gibt `rechteSetzen` absichtlich `false`: Das ist kein Fehler.
		if (gleich || rechteSetzen(person.id, entzogen))
			melden(`Rechte von ${person.name} gespeichert.`);
		else melden('Das war nicht möglich.');
	}
</script>

<Bestaetigung
	bind:offen
	rueckmeldung="sperren"
	titel="Rechte von {person.name}"
	bestaetigenText="Speichern"
	onbestaetigen={speichern}
>
	<RechteSchalter bind:erlaubt />
</Bestaetigung>
