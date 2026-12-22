<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import BottomSheet from '#lib/components/BottomSheet.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import {
		ernaehrungText,
		platzText,
		type Anmeldung,
		type Ernaehrung
	} from '#lib/demo/anmeldungen.ts';

	/*
	 * Personendetails einer Anmeldung (Rework P10, Brief §9.3): ab 960 px ein
	 * Panel am rechten Rand, darunter ein Bottom Sheet. Gezeigt wird nur, was
	 * für die Aktion nötig ist: voller Name, Gruppe, Platz und Ernährungsform
	 * (Entscheidung des Projektinitiators vom 13.11.2026). Welche Allergien ein
	 * Kind hat, steht hier bewusst nicht (Küchenübersicht hinter „Namen für die
	 * Küche zeigen“ bzw. Notfallkarte); nur die Marke „Allergie hinterlegt“,
	 * damit die Leitung weiß, dass sie nachsehen muss (Nachtrag 13.11., wie F1
	 * in der Kinderliste). Die Notfallkarte gibt es nur über das Stammblatt; der Link
	 * dorthin erscheint nur, wenn der Aufrufer `stammblattKind` übergibt, also
	 * die Person das Kind ohnehin sehen darf.
	 */
	let {
		person,
		aktion,
		ernaehrung,
		allergie = false,
		stammblattKind,
		onschliessen
	}: {
		/** Die gewählte Anmeldung; ohne sie ist das Panel zu. */
		person: Anmeldung | undefined;
		/** Titel der Aktion, steht als Überzeile im Panel. */
		aktion: string;
		/**
		 * Ernährungsform, die gezeigt werden darf. Fehlt sie (Einwilligung in
		 * Gesundheitsdaten gilt nicht mehr), steht „Keine Angabe“, nie der
		 * gespeicherte Wert der Anmeldung.
		 */
		ernaehrung?: Ernaehrung;
		/**
		 * Ob eine Allergie hinterlegt ist, die gezeigt werden darf (bei bekannten
		 * Kindern nur mit heute gültiger Einwilligung). Nie welche.
		 */
		allergie?: boolean;
		/** Id des Kindes, wenn ein Link ins Stammblatt erlaubt ist. */
		stammblattKind?: string;
		onschliessen: () => void;
	} = $props();

	const uid = $props.id();
	const titelId = `person-${uid}`;
	const offen = $derived(!!person);

	let dialog = $state<HTMLDialogElement>();
	let titel = $state<HTMLHeadingElement>();

	// Gleiche Grenze wie Glocke, Profilmenü und Aufgaben-Liste.
	let pc = $state(true);
	if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
		const breit = window.matchMedia('(min-width: 960px)');
		pc = breit.matches;
		$effect(() => {
			const folgen = (e: MediaQueryListEvent) => {
				if (offen) onschliessen();
				pc = e.matches;
			};
			breit.addEventListener('change', folgen);
			return () => breit.removeEventListener('change', folgen);
		});
	}

	// Das Panel am PC folgt dem Zustand; der Fokus geht auf den Namen.
	$effect(() => {
		if (dialog) {
			if (offen && !dialog.open) dialog.showModal();
			if (!offen && dialog.open) dialog.close();
		}
		if (offen) void tick().then(() => titel?.focus());
	});
</script>

{#snippet inhalt(p: Anmeldung)}
	<div class="kopf">
		<div>
			<p class="ueber">{aktion}</p>
			<h2 id={titelId} bind:this={titel} tabindex="-1">{p.vorname} {p.nachname}</h2>
		</div>
		<button type="button" class="zu" aria-label="Schließen" onclick={onschliessen}>
			<Icon name="x" groesse={20} />
		</button>
	</div>
	<dl class="angaben">
		<div>
			<dt><Icon name="gruppen" groesse={18} /> Gruppe</dt>
			<dd>{p.gruppe}</dd>
		</div>
		<div>
			<dt>
				<Icon name={p.status === 'angemeldet' ? 'circle-check' : 'clock'} groesse={18} /> Platz
			</dt>
			<dd><span class={['platz', p.status]}>{platzText[p.status]}</span></dd>
		</div>
		<div>
			<dt><Icon name="utensils" groesse={18} /> Ernährung</dt>
			<dd>{ernaehrung ? ernaehrungText[ernaehrung] : 'Keine Angabe'}</dd>
		</div>
		{#if allergie}
			<div>
				<dt><Icon name="triangle-alert" groesse={18} /> Allergie</dt>
				<dd><span class="marke-allergie">hinterlegt</span></dd>
			</div>
		{/if}
	</dl>
	{#if stammblattKind}
		<a
			class="stammblatt"
			href={resolve('/leitung/gruppe/[kind]', { kind: stammblattKind })}
			onclick={onschliessen}
		>
			<Icon name="id-card" groesse={18} /><span>Notfallkarte und Kontakte im Stammblatt</span>
			<Icon name="chevron-right" groesse={18} />
		</a>
	{/if}
{/snippet}

{#if pc}
	<dialog
		bind:this={dialog}
		class="personen-panel"
		aria-labelledby={titelId}
		onclose={() => {
			// Esc schließt am Zustand vorbei.
			if (!dialog?.open && offen) onschliessen();
		}}
		onclick={(e) => {
			// Klick auf den abgedunkelten Hintergrund schließt.
			if (e.target === dialog) onschliessen();
		}}
	>
		{#if person}<div class="inhalt">{@render inhalt(person)}</div>{/if}
	</dialog>
{:else}
	<BottomSheet {offen} {onschliessen} klasse="personen-sheet" ariaLabelledby={titelId}>
		{#if person}<div class="sheet-inhalt">{@render inhalt(person)}</div>{/if}
	</BottomSheet>
{/if}

<style>
	/* Panel am rechten Rand über die ganze Höhe. */
	.personen-panel {
		margin: 0 0 0 auto;
		width: min(400px, 100%);
		max-width: 100%;
		height: 100dvh;
		max-height: 100dvh;
		padding: 0;
		border: 0;
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	.personen-panel::backdrop {
		background: rgba(11, 40, 42, 0.45);
	}
	.inhalt {
		box-sizing: border-box;
		min-height: 100%;
		padding: var(--abstand-5);
	}
	.inhalt,
	.sheet-inhalt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
	}
	.kopf {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--abstand-3);
	}
	.ueber {
		margin: 0 0 var(--abstand-1);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	h2:focus {
		outline: none;
	}
	.zu {
		flex: none;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		margin: -8px -8px 0 0;
		border: 0;
		border-radius: var(--radius-knopf);
		background: transparent;
		color: var(--text);
		cursor: pointer;
	}
	.zu:hover {
		background: var(--hintergrund);
	}
	.angaben {
		margin: 0;
		display: flex;
		flex-direction: column;
	}
	.angaben div {
		display: grid;
		grid-template-columns: 130px minmax(0, 1fr);
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		border-top: 1px solid var(--farbe-linie);
	}
	.angaben div:first-child {
		border-top: none;
	}
	dt {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	dd {
		margin: 0;
		font-weight: 700;
	}
	.platz {
		display: inline-block;
		padding: var(--abstand-1) var(--abstand-2);
		border-radius: var(--radius-pille);
		font-size: var(--text-etikett);
	}
	.platz.angemeldet {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.platz.warteliste {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.marke-allergie {
		display: inline-block;
		padding: var(--abstand-1) var(--abstand-2);
		border-radius: var(--radius-pille);
		font-size: var(--text-etikett);
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.stammblatt {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 48px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		color: var(--text);
		font-weight: 700;
		text-decoration: none;
		transition: border-color 0.15s;
	}
	.stammblatt span {
		flex: 1;
	}
	.stammblatt:hover {
		border-color: var(--akzent);
	}
</style>
