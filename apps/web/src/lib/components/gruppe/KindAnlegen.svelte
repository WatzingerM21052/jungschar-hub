<script lang="ts">
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import EinladungsLink from '#lib/components/gruppe/EinladungsLink.svelte';
	import { kindAnlegen } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { KIND_NAME_MAX } from '#lib/verwaltung/gruppen.ts';
	import type { Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';

	/*
	 * Kind selbst anlegen (Spez. §4.1 Weg 1): nur Vor- und Nachname. Danach
	 * erscheint gleich darunter der Einladungs-Link für die Eltern, die den Rest
	 * (Notfallkarte, Erlaubnisse, Abholung) selbst eintragen. Mit `karte` steht
	 * alles in einer Karte mit Überschrift und Erklärung (Teil „Aufnehmen“,
	 * darunter steht schon ein h2) — ohne `karte` (Teil „Kinder“, direkt unter
	 * der Seiten-h1) ist die Ergebnis-Überschrift ein h2 statt h3, damit keine
	 * Ebene überspringt (Follow-up E).
	 */
	let {
		gruppe,
		stichtag,
		karte = false,
		knopf = true
	}: {
		gruppe: Verwaltungsgruppe;
		stichtag: string;
		karte?: boolean;
		/** false: Der Knopf steht woanders (leere Gruppe) und ruft `oeffnen` auf. */
		knopf?: boolean;
	} = $props();

	const uid = $props.id();
	let offen = $state(false);
	let vorname = $state('');
	let nachname = $state('');
	let versucht = $state(false);
	let angelegt = $state<{ vorname: string; code: string; erstellt: string }>();
	let ergebnisTitel = $state<HTMLElement>();

	const fehlerVorname = $derived(
		versucht && !vorname.trim() ? 'Bitte gib den Vornamen ein.' : undefined
	);
	const fehlerNachname = $derived(
		versucht && !nachname.trim() ? 'Bitte gib den Nachnamen ein.' : undefined
	);

	export function oeffnen() {
		vorname = '';
		nachname = '';
		versucht = false;
		offen = true;
	}

	function pruefen(): boolean {
		versucht = true;
		if (!vorname.trim()) document.getElementById(`vorname-${uid}`)?.focus();
		else if (!nachname.trim()) document.getElementById(`nachname-${uid}`)?.focus();
		else return true;
		return false;
	}

	async function speichern() {
		const ergebnis = kindAnlegen(gruppe.id, vorname, nachname, stichtag);
		if (!ergebnis) {
			melden('Das Kind konnte nicht angelegt werden.');
			return;
		}
		angelegt = { vorname: vorname.trim(), code: ergebnis.code, erstellt: stichtag };
		await tick();
		ergebnisTitel?.focus();
	}
</script>

<div class={['kind-anlegen', { karte }]}>
	{#if karte}
		<h3>Kind selbst anlegen</h3>
		<p class="erklaerung">
			Du kennst das Kind schon? Leg es mit Vor- und Nachnamen an. Den Rest tragen die Eltern über
			ihren Einladungs-Link ein.
		</p>
	{/if}
	{#if knopf}<div class="knopf">
			<Knopf variante={karte ? 'haupt' : 'neben'} onclick={oeffnen}>Kind anlegen</Knopf>
		</div>{/if}

	{#if angelegt}
		<section class="ergebnis" aria-labelledby="ergebnis-{uid}">
			<svelte:element
				this={karte ? 'h3' : 'h2'}
				id="ergebnis-{uid}"
				class="ergebnis-titel"
				tabindex="-1"
				bind:this={ergebnisTitel}
			>
				{angelegt.vorname} ist angelegt
			</svelte:element>
			<p class="erklaerung">
				Schick den Eltern diesen Link. Damit tragen sie Notfallkarte, Erlaubnisse und Abholung
				selbst ein.
			</p>
			<EinladungsLink code={angelegt.code} erstellt={angelegt.erstellt} />
			<div>
				<Knopf variante="leise" onclick={() => (angelegt = undefined)}>Fertig</Knopf>
			</div>
		</section>
	{/if}
</div>

<Bestaetigung
	bind:offen
	rueckmeldung="aufnehmen"
	titel="Kind anlegen"
	bestaetigenText="Anlegen"
	{pruefen}
	onbestaetigen={speichern}
>
	<p class="erklaerung">
		Für die Gruppe {gruppe.name}. Danach bekommst du einen Einladungs-Link für die Eltern.
	</p>
	<div class="felder">
		<Feld id="vorname-{uid}" label="Vorname" pflicht fehler={fehlerVorname}>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					autocomplete="off"
					maxlength={KIND_NAME_MAX}
					bind:value={vorname}
				/>
			{/snippet}
		</Feld>
		<Feld id="nachname-{uid}" label="Nachname" pflicht fehler={fehlerNachname}>
			{#snippet children(a)}
				<input
					{...a}
					type="text"
					autocomplete="off"
					maxlength={KIND_NAME_MAX}
					bind:value={nachname}
				/>
			{/snippet}
		</Feld>
	</div>
</Bestaetigung>

<style>
	.kind-anlegen {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.kind-anlegen.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
	}
	h3,
	.ergebnis-titel {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.ergebnis-titel:focus {
		outline: none;
	}
	.erklaerung {
		margin: 0;
		color: var(--text-leise);
		line-height: 1.5;
	}
	.knopf {
		display: flex;
	}
	.ergebnis {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		box-shadow: inset 0 0 0 2px var(--akzent-hell);
	}
	.karte .ergebnis {
		background: var(--hintergrund);
		box-shadow: none;
	}
	.felder {
		display: grid;
		gap: var(--abstand-3);
		margin-top: var(--abstand-3);
	}
</style>
