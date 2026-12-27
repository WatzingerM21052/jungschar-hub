<script lang="ts">
	import { dateigroesse } from '#lib/dateigroesse.ts';
	import Icon from './Icon.svelte';
	import ErfolgKnopf from './ErfolgKnopf.svelte';

	/*
	 * Ablagefeld für eine Datei (Rework P9f2b §0b.4) statt des Dateiknopfs des
	 * Browsers: gestrichelte Fläche „Datei hierher ziehen oder auswählen“. Das
	 * echte `input type="file"` liegt sichtbar-versteckt im Label (nicht
	 * `display: none`), damit Tastatur und Bildschirmleser es erreichen.
	 * Nach der Wahl (oder mit `vorhanden`) steht der Name mit „Entfernen“ da.
	 * `onentfernen` sagt, was entfernt wurde: die neu gewählte `datei` oder
	 * der schon gespeicherte Anhang (`vorhanden`); den hält der Aufrufer.
	 */
	let {
		bezeichnung,
		hinweis,
		accept,
		datei = $bindable(null),
		vorhanden,
		onentfernen,
		fehler,
		freiwillig = false
	}: {
		bezeichnung: string;
		hinweis: string;
		accept: string;
		datei?: File | null;
		/** Name eines schon gespeicherten Anhangs. */
		vorhanden?: string;
		onentfernen?: (was: 'datei' | 'vorhanden') => void;
		fehler?: string;
		freiwillig?: boolean;
	} = $props();

	const uid = $props.id();
	let ziehen = $state(false);
	const name = $derived(datei?.name ?? vorhanden);

	function waehlen(f: File | undefined) {
		if (f) datei = f;
	}
	function entfernen() {
		if (datei) {
			datei = null;
			onentfernen?.('datei');
		} else onentfernen?.('vorhanden');
	}
</script>

<div class="ablagefeld">
	<span class="bezeichnung" id="ablage-{uid}"
		>{bezeichnung}{#if freiwillig}<span class="optional">&nbsp;(freiwillig)</span>{/if}</span
	>
	{#if name}
		<div class="gewaehlt">
			<Icon name="paperclip" groesse={18} />
			<span class="name">{name}</span>
			{#if datei}<span class="groesse">{dateigroesse(datei.size)}</span>{/if}
			<ErfolgKnopf
				dauer={0}
				ansage="Entfernt"
				variante="leise"
				aria-label="Entfernen: {name}"
				onaktion={entfernen}>Entfernen</ErfolgKnopf
			>
		</div>
	{:else}
		<label
			class="ablage"
			data-ziehen={ziehen ? '' : undefined}
			ondragover={(e) => {
				e.preventDefault();
				ziehen = true;
			}}
			ondragleave={() => (ziehen = false)}
			ondrop={(e) => {
				e.preventDefault();
				ziehen = false;
				waehlen(e.dataTransfer?.files?.[0]);
			}}
		>
			<input
				class="unsichtbar"
				type="file"
				{accept}
				aria-label="{bezeichnung}: Datei auswählen"
				aria-describedby="ablage-hinweis-{uid}"
				aria-invalid={fehler ? 'true' : undefined}
				onchange={(e) => waehlen(e.currentTarget.files?.[0])}
			/>
			<span class="kachel" aria-hidden="true"><Icon name="upload" groesse={22} /></span>
			<span class="worte">
				<span class="aufforderung">
					Datei <span class="nur-maus">hierher ziehen oder</span>
					<span class="auswaehlen">auswählen</span>
				</span>
				<span class="hinweis" id="ablage-hinweis-{uid}">{hinweis}</span>
			</span>
		</label>
	{/if}
	{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
</div>

<style>
	.ablagefeld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
		color: var(--text);
	}
	.bezeichnung {
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.optional {
		font-weight: 400;
		color: var(--text-leise);
	}
	.ablage {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
		border: 1.5px dashed var(--farbe-petrol-500);
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
		color: var(--text-leise);
		font-size: var(--text-klein);
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s,
			box-shadow 0.15s;
	}
	.ablage:hover {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.ablage[data-ziehen] {
		border-style: solid;
		border-color: var(--akzent);
		background: var(--akzent-hell);
		box-shadow: inset 0 0 0 2px var(--akzent);
	}
	/* Gleiche Ablagefläche wie bei den Bildern (`BildHochladen`). */
	.kachel {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--flaeche);
		color: var(--akzent);
		box-shadow: 0 0 0 1px var(--farbe-linie);
		transition:
			background-color 0.15s,
			color 0.15s;
	}
	[data-ziehen] .kachel {
		background: var(--akzent);
		color: var(--flaeche);
	}
	.worte {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	@media (pointer: coarse) {
		.nur-maus {
			display: none;
		}
	}
	.ablage:has(:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.aufforderung {
		color: var(--text);
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.auswaehlen {
		color: var(--akzent);
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.hinweis {
		font-size: var(--text-etikett);
	}
	.gewaehlt {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 0 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
	}
	.name {
		flex: 1 1 auto;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.groesse {
		flex: none;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.fehler {
		margin: 0;
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--warnung);
	}
	/* Sichtbar versteckt, im Label (position: relative) verankert. */
	.unsichtbar {
		position: absolute;
		inset: 0 auto auto 0;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}
</style>
