<script lang="ts">
	import { untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import { rechteSetzen } from '#lib/demo/rechteAktionen.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { GL_RECHTE, type GlRecht, type Person } from '#lib/verwaltung/modell.ts';

	/*
	 * „Rechte einschränken…“ (Paket 5b Task 6, Spez. §1, Entscheidung 23.10.):
	 * Nur der Admin nimmt einer GL einzelne Aktionen weg. Je Recht ein Schalter,
	 * „an“ heißt: Die Person darf das. Ansehen bleibt immer erlaubt. Die
	 * Schalter werden bei jedem Öffnen aus `person.eingeschraenkt` neu gesetzt,
	 * damit nichts aus einem abgebrochenen Versuch stehen bleibt.
	 */
	let { person, offen = $bindable(false) }: { person: Person; offen?: boolean } = $props();

	const uid = $props.id();
	let erlaubt = $state<Record<GlRecht, boolean>>(werteAus(undefined));

	function werteAus(entzogen: GlRecht[] | undefined): Record<GlRecht, boolean> {
		return Object.fromEntries(
			GL_RECHTE.map((r) => [r.recht, !(entzogen ?? []).includes(r.recht)])
		) as Record<GlRecht, boolean>;
	}

	$effect(() => {
		if (offen) untrack(() => (erlaubt = werteAus(person.eingeschraenkt)));
	});

	function speichern() {
		const entzogen = GL_RECHTE.map((r) => r.recht).filter((r) => !erlaubt[r]);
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
	rueckmeldung="speichern"
	titel="Rechte von {person.name}"
	bestaetigenText="Speichern"
	onbestaetigen={speichern}
>
	<p class="satz">Nimm nur weg, was gerade nicht klappt. Ansehen bleibt immer erlaubt.</p>
	<div class="schalter">
		{#each GL_RECHTE as r (r.recht)}
			<Schalter
				id="recht-{uid}-{r.recht}"
				label={r.titel}
				beschreibung={r.text}
				bind:an={erlaubt[r.recht]}
			/>
		{/each}
	</div>
</Bestaetigung>

<style>
	.satz {
		margin: 0 0 var(--abstand-1);
		color: var(--text);
	}
	/* Die letzte Zeile braucht keine Linie darunter, die Knöpfe folgen. */
	.schalter {
		display: grid;
	}
</style>
