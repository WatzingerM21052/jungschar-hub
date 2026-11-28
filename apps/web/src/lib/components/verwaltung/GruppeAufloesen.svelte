<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import {
		aufloesungBeantragen,
		gruppeAufloesenDirekt
	} from '#lib/demo/verwaltungAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { AufloesungsWahl, Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import { istAdmin } from '#lib/verwaltung/rechte.ts';

	/*
	 * Gruppe mit Kindern auflösen (Spez. §2.3), aus der Verwaltung und von der
	 * Gruppenseite. Genau eine Wahl, was mit den Kindern passiert. Der Admin
	 * löst direkt auf, alle anderen (GL der Gruppe, Verantwortliche) stellen
	 * eine Anfrage, die der Admin bestätigt.
	 */
	let { gruppe, offen = $bindable(false) }: { gruppe: Verwaltungsgruppe; offen?: boolean } =
		$props();

	const uid = $props.id();
	const admin = $derived(istAdmin(ich()));
	// Alle Kinder mit dieser Gruppe, auch gesperrte: genau die bewegt die Auflösung.
	const anzahl = $derived(demo.kinder.filter((k) => k.gruppen.includes(gruppe.id)).length);
	const ziele = $derived(demo.gruppen.filter((g) => g.id !== gruppe.id));

	let art = $state<AufloesungsWahl['art'] | ''>('');
	let ziel = $state('');
	let versucht = $state(false);
	const artFehler = $derived(
		versucht && !art ? 'Bitte wähle, was mit den Kindern passiert.' : undefined
	);
	const zielFehler = $derived(
		versucht && art === 'verschieben' && !ziel ? 'Bitte wähle eine Gruppe.' : undefined
	);

	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			art = '';
			ziel = ziele.length === 1 ? ziele[0].id : '';
			versucht = false;
		}
		warOffen = offen;
	});

	function pruefen(): boolean {
		versucht = true;
		if (!art) {
			document.querySelector<HTMLInputElement>(`#wahl-${uid} input`)?.focus();
			return false;
		}
		if (art === 'verschieben' && !ziel) {
			document.getElementById(`ziel-${uid}`)?.focus();
			return false;
		}
		return true;
	}

	function wahl(): AufloesungsWahl {
		if (art === 'verschieben') return { art, zielGruppe: ziel };
		if (art === 'herausnehmen') return { art };
		return { art: 'nicht-mehr-dabei' };
	}

	function ausfuehren() {
		const heute = demoStichtag(tagSchluessel(new Date()));
		const name = gruppe.name;
		if (admin) {
			if (gruppeAufloesenDirekt(gruppe.id, wahl(), heute)) melden(`Gruppe ${name} aufgelöst.`);
			else melden('Das war nicht möglich.');
		} else if (aufloesungBeantragen(gruppe.id, wahl(), heute)) {
			melden('Anfrage gestellt. Der Admin bestätigt die Auflösung.');
		} else {
			melden('Das war nicht möglich.');
		}
	}

	const optionen = $derived([
		...(ziele.length
			? [
					{
						id: 'verschieben' as const,
						text: 'In eine andere Gruppe verschieben',
						hilfe: 'Die Leitung der neuen Gruppe nimmt sie an.'
					}
				]
			: []),
		{
			id: 'herausnehmen' as const,
			text: 'Nur aus der Gruppe nehmen',
			hilfe: 'Sie stehen dann bei den Verantwortlichen unter ‚Nicht zugeordnet‘.'
		},
		{
			id: 'nicht-mehr-dabei' as const,
			text: 'Als ‚nicht mehr dabei‘ melden',
			hilfe: 'Sie werden gesperrt, und es entsteht je Kind eine Löschanfrage.'
		}
	]);
</script>

<Bestaetigung
	bind:offen
	rueckmeldung={admin ? 'zuruecknehmen' : 'senden'}
	titel="Gruppe {gruppe.name} auflösen"
	bestaetigenText={admin ? 'Auflösen' : 'Anfrage an den Admin'}
	gefaehrlich={admin}
	{pruefen}
	onbestaetigen={ausfuehren}
>
	<fieldset
		id="wahl-{uid}"
		class="wahl"
		aria-describedby={artFehler ? `wahl-${uid}-fehler` : `wahl-${uid}-satz`}
	>
		<legend
			>{anzahl === 1
				? 'Was passiert mit dem Kind?'
				: `Was passiert mit den ${anzahl} Kindern?`}</legend
		>
		{#each optionen as o (o.id)}
			<label class="option" class:gewaehlt={art === o.id}>
				<input
					type="radio"
					name="wahl-{uid}"
					value={o.id}
					bind:group={art}
					aria-labelledby="text-{o.id}-{uid}"
					aria-describedby="hilfe-{o.id}-{uid}"
				/>
				<span class="option-text" id="text-{o.id}-{uid}">{o.text}</span>
				<span class="option-hilfe" id="hilfe-{o.id}-{uid}">{o.hilfe}</span>
			</label>
			{#if o.id === 'verschieben' && art === 'verschieben'}
				<div class="ziel">
					<label for="ziel-{uid}">Zielgruppe</label>
					<select
						id="ziel-{uid}"
						bind:value={ziel}
						aria-invalid={zielFehler ? 'true' : undefined}
						aria-describedby={zielFehler ? `ziel-${uid}-fehler` : undefined}
					>
						<option value="" disabled>Bitte wählen</option>
						{#each ziele as g (g.id)}
							<option value={g.id}>{g.symbol ? `${g.symbol} ` : ''}{g.name}</option>
						{/each}
					</select>
					{#if zielFehler}<span class="fehler" id="ziel-{uid}-fehler">{zielFehler}</span>{/if}
				</div>
			{/if}
		{/each}
		{#if artFehler}<span class="fehler" id="wahl-{uid}-fehler">{artFehler}</span>{/if}
	</fieldset>
	<p class="satz" id="wahl-{uid}-satz">
		Kinder, die auch in einer anderen Gruppe sind, bleiben dort.
	</p>
</Bestaetigung>

<style>
	.wahl {
		margin: 0;
		padding: 0;
		border: none;
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
	}
	legend {
		padding: 0;
		margin-bottom: var(--abstand-2);
		font-weight: 700;
		color: var(--text);
	}
	.option {
		position: relative;
		display: grid;
		gap: var(--abstand-1);
		min-height: 48px;
		padding: var(--abstand-2) var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		color: var(--text);
		cursor: pointer;
	}
	.option.gewaehlt {
		border-color: var(--akzent);
		box-shadow: inset 0 0 0 1px var(--akzent);
	}
	.option input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.option:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.option-text {
		font-weight: 700;
	}
	.option-hilfe {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.ziel {
		display: grid;
		gap: var(--abstand-1);
		padding: 0 var(--abstand-1) var(--abstand-1);
	}
	.ziel label {
		font-weight: 700;
		font-size: 14px;
		color: var(--text);
	}
	select {
		font: inherit;
		width: 100%;
		min-width: 0;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
	}
	select:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	select[aria-invalid='true'] {
		border-color: var(--warnung);
	}
	.satz {
		margin: var(--abstand-3) 0 0;
		font-size: 14px;
	}
	.fehler {
		font-size: 14px;
		font-weight: 700;
		color: var(--warnung);
	}
</style>
