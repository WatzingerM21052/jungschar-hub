<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { gruppeSamtKindernLoeschen } from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';

	/*
	 * Nur der Admin: Gruppe samt Kindern löschen (Spez. §5, global constraints
	 * „Massen-Löschung“). Zwei Hürden: Gruppenname abtippen und das eigene
	 * Passwort eingeben (Entscheidung 0004; die Testversion nimmt jedes an).
	 */
	let { gruppe, offen = $bindable(false) }: { gruppe: Verwaltungsgruppe; offen?: boolean } =
		$props();

	const uid = $props.id();
	const kinder = $derived(demo.kinder.filter((k) => k.gruppen.includes(gruppe.id)));
	const geloescht = $derived(kinder.filter((k) => k.gruppen.length === 1).length);
	const bleiben = $derived(kinder.length - geloescht);

	let eingabe = $state('');
	let passwort = $state('');
	let versucht = $state(false);
	const nameFehler = $derived(
		versucht && eingabe.trim() !== gruppe.name ? 'Der Name stimmt noch nicht.' : undefined
	);
	const passwortFehler = $derived(
		versucht && !passwort ? 'Bitte gib dein Passwort ein.' : undefined
	);

	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			eingabe = '';
			passwort = '';
			versucht = false;
		}
		warOffen = offen;
	});

	function pruefen(): boolean {
		versucht = true;
		if (eingabe.trim() !== gruppe.name) {
			document.getElementById(`name-${uid}`)?.focus();
			return false;
		}
		if (!passwort) {
			document.getElementById(`passwort-${uid}`)?.focus();
			return false;
		}
		return true;
	}

	function loeschen() {
		const name = gruppe.name;
		const heute = demoStichtag(tagSchluessel(new Date()));
		if (gruppeSamtKindernLoeschen(gruppe.id, { gruppenname: eingabe, passwort }, heute))
			melden(`Gruppe ${name} samt Kindern gelöscht.`);
		else melden('Das war nicht möglich.');
	}

	const text = $derived.by(() => {
		const teil1 = geloescht === 1 ? '1 Kind wird gelöscht' : `${geloescht} Kinder werden gelöscht`;
		const teil2 =
			bleiben === 0
				? ''
				: bleiben === 1
					? ', 1 ist auch in einer anderen Gruppe und bleibt dort'
					: `, ${bleiben} sind auch in einer anderen Gruppe und bleiben dort`;
		return `${teil1}${teil2}. Der Admin kann alles 30 Tage lang wiederherstellen. Alle Verantwortlichen bekommen einen Hinweis.`;
	});
</script>

<Bestaetigung
	bind:offen
	rueckmeldung="entfernen"
	titel="Gruppe {gruppe.name} samt Kindern löschen"
	bestaetigenText="Löschen"
	gefaehrlich
	{pruefen}
	onbestaetigen={loeschen}
>
	<div class="inhalt">
		<p>{text}</p>
		<Feld
			id="name-{uid}"
			label="Zum Bestätigen den Gruppennamen eintippen"
			pflicht
			hilfe="Genau so: {gruppe.name}"
			fehler={nameFehler}
		>
			{#snippet children(a)}
				<input {...a} type="text" autocomplete="off" bind:value={eingabe} />
			{/snippet}
		</Feld>
		<Feld
			id="passwort-{uid}"
			label="Dein Passwort"
			pflicht
			hilfe="Testversion: Jedes Passwort wird angenommen."
			fehler={passwortFehler}
		>
			{#snippet children(a)}
				<input {...a} type="password" autocomplete="current-password" bind:value={passwort} />
			{/snippet}
		</Feld>
	</div>
</Bestaetigung>

<style>
	.inhalt {
		display: grid;
		gap: var(--abstand-3);
	}
	p {
		margin: 0;
	}
</style>
