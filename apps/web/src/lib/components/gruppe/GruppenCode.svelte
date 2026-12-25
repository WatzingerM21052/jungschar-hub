<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { demo, gruppenCodeErzeugen } from '#lib/demo/zustand.svelte.ts';
	import { kopieren } from '#lib/kopieren.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { gueltigBis, istGueltig } from '#lib/verwaltung/gruppen.ts';
	import type { Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Anmeldung mit Gruppen-Code (Spez. §4.1 Weg 2): Eltern melden ihr Kind
	 * selbst an, die GL bestätigt danach. Ein Code gilt 14 Tage, ein neuer
	 * ersetzt den alten sofort (deshalb die Rückfrage).
	 */
	let { gruppe, stichtag }: { gruppe: Verwaltungsgruppe; stichtag: string } = $props();

	const uid = $props.id();
	let rueckfrage = $state(false);

	const eintrag = $derived(demo.gruppenCodes.find((c) => c.gruppeId === gruppe.id));
	const gueltig = $derived(eintrag ? istGueltig(eintrag.erstellt, stichtag) : false);

	function erzeugen() {
		const neu = !eintrag;
		if (!gruppenCodeErzeugen(gruppe.id, stichtag)) return;
		melden(neu ? 'Code erstellt.' : 'Neuer Code erstellt. Der alte gilt nicht mehr.');
	}
</script>

<section class="karte" aria-labelledby="code-{uid}">
	<!-- User 30.11.: Erklärsätze hinter ⓘ, damit die Seite ruhig bleibt. -->
	<div class="titelzeile">
		<h3 id="code-{uid}">Anmeldung mit Gruppen-Code</h3>
		<Erklaerung
			titel="Anmeldung mit Gruppen-Code"
			text="Eltern geben den Code in der App ein und melden ihr Kind selbst an. Du bestätigst danach."
		/>
	</div>

	{#if !eintrag}
		<div class="knoepfe">
			<ErfolgKnopf art="erzeugen" ansage="Code erstellt" variante="haupt" onaktion={erzeugen}
				>Code erstellen</ErfolgKnopf
			>
		</div>
	{:else}
		<div class={['code', { abgelaufen: !gueltig }]}>
			<span class="wert">{eintrag.code}</span>
			<span class="stand">
				{#if gueltig}
					gültig bis {datumText(gueltigBis(eintrag.erstellt))}
				{:else}
					abgelaufen
				{/if}
			</span>
		</div>
		<div class="knoepfe">
			{#if gueltig}
				<ErfolgKnopf
					art="kopieren"
					zuerst
					pruefen={() => !!navigator.clipboard}
					onaktion={() => kopieren(eintrag.code, 'Code kopiert.')}>Kopieren</ErfolgKnopf
				>
				<Knopf variante="leise" onclick={() => (rueckfrage = true)}>Neuen Code erstellen</Knopf>
			{:else}
				<ErfolgKnopf ansage="Neuer Code erstellt" variante="haupt" onaktion={erzeugen}
					>Neuen Code erstellen</ErfolgKnopf
				>
			{/if}
		</div>
	{/if}
	<p class="hinweis">Gilt 14 Tage. In der Testversion wird nichts verschickt.</p>
</section>

<Bestaetigung
	bind:offen={rueckfrage}
	rueckmeldung="erzeugen"
	titel="Neuen Code erstellen?"
	bestaetigenText="Neuen Code erstellen"
	onbestaetigen={erzeugen}
>
	Der alte Code gilt dann nicht mehr.
</Bestaetigung>

<style>
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.titelzeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.code {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--abstand-1) var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-4);
		border: 1.5px dashed var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
	}
	.wert {
		font-size: 30px;
		font-weight: 700;
		letter-spacing: 0.08em;
		font-variant-numeric: tabular-nums;
		user-select: all;
		color: var(--text);
	}
	.stand {
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--text-leise);
	}
	.abgelaufen .wert {
		color: var(--text-leise);
		text-decoration: line-through;
	}
	.abgelaufen .stand {
		color: var(--warnung);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.hinweis {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
