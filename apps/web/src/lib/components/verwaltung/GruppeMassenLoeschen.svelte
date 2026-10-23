<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { gruppeSamtKindernLoeschen } from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';

	/*
	 * Nur der Admin: Gruppe samt Kindern löschen (Spez. §5, global constraints
	 * „Massen-Löschung“). Zwei Hürden: Gruppenname abtippen und erneut
	 * anmelden (in der Testversion nur ein simulierter Schritt).
	 */
	let { gruppe, offen = $bindable(false) }: { gruppe: Verwaltungsgruppe; offen?: boolean } =
		$props();

	const uid = $props.id();
	const kinder = $derived(demo.kinder.filter((k) => k.gruppen.includes(gruppe.id)));
	const geloescht = $derived(kinder.filter((k) => k.gruppen.length === 1).length);
	const bleiben = $derived(kinder.length - geloescht);

	let eingabe = $state('');
	let neuAngemeldet = $state(false);
	let versucht = $state(false);
	const nameFehler = $derived(
		versucht && eingabe.trim() !== gruppe.name ? 'Der Name stimmt noch nicht.' : undefined
	);
	const anmeldenFehler = $derived(
		versucht && !neuAngemeldet ? 'Bitte melde dich zuerst erneut an.' : undefined
	);

	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			eingabe = '';
			neuAngemeldet = false;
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
		if (!neuAngemeldet) {
			document.getElementById(`anmelden-${uid}`)?.focus();
			return false;
		}
		return true;
	}

	function loeschen() {
		const name = gruppe.name;
		const heute = demoStichtag(tagSchluessel(new Date()));
		if (gruppeSamtKindernLoeschen(gruppe.id, { gruppenname: eingabe, neuAngemeldet }, heute))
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
		<div class="anmelden">
			{#if neuAngemeldet}
				<span class="angemeldet" role="status">✓ Angemeldet</span>
			{:else}
				<Knopf
					id="anmelden-{uid}"
					aria-describedby="anmelden-{uid}-satz{anmeldenFehler ? ` anmelden-${uid}-fehler` : ''}"
					onclick={() => (neuAngemeldet = true)}>Erneut anmelden</Knopf
				>
			{/if}
			<span class="satz" id="anmelden-{uid}-satz"
				>Testversion: Im Echtbetrieb meldest du dich hier mit Passkey oder Passwort neu an.</span
			>
			{#if anmeldenFehler}<span class="fehler" id="anmelden-{uid}-fehler">{anmeldenFehler}</span
				>{/if}
		</div>
	</div>
</Bestaetigung>

<style>
	.inhalt {
		display: grid;
		gap: 14px;
	}
	p {
		margin: 0;
	}
	.anmelden {
		display: grid;
		justify-items: start;
		gap: 6px;
	}
	.angemeldet {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 700;
		color: var(--akzent);
	}
	.satz {
		font-size: 13px;
		color: var(--text-leise);
	}
	.fehler {
		font-size: 14px;
		font-weight: 700;
		color: var(--farbe-warnung);
	}
</style>
