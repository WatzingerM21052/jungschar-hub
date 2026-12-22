<script lang="ts">
	import { resolve } from '$app/paths';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { allergenName, type AllergenId } from '#lib/allergene.ts';
	import { fotoAnmerkungen, fotosMarke, fotoStand } from '#lib/verwaltung/fotos.ts';
	import type { Kind } from '#lib/verwaltung/modell.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Marken „Auf einen Blick“ unter dem Namen im Stammblatt, seit Paket 5
	 * (30.11.) gleich für Familie und Leitung. Die Allergie-Marke nennt die
	 * Allergene und springt zur Notfallkarte, öffnet sie aber nicht (bei der
	 * Leitung wäre das ein Protokolleintrag, Design-Runde D1). Die Foto-Marke
	 * steht immer da (D2). Was nur die Leitung braucht (ohne Eltern-Konto,
	 * Wechsel, offene Vorschläge), kommt über die optionalen Angaben.
	 */
	let {
		kind,
		stichtag,
		gesundheit,
		widerrufBis,
		ohneElternKonto = false,
		wechselZiel,
		vorschlaege = 0,
		zumStammblatt = false
	}: {
		kind: Kind;
		stichtag: string;
		/** Einwilligung in Gesundheitsdaten gilt heute. */
		gesundheit: boolean;
		/** Letzter Tag, an dem die Notfallkarte nach einem Widerruf noch sichtbar ist (Text). */
		widerrufBis?: string;
		ohneElternKonto?: boolean;
		wechselZiel?: string;
		vorschlaege?: number;
		/** Im Steckbrief der Kinderliste: Die Allergie-Marke springt ins Stammblatt statt auf dieselbe Seite. */
		zumStammblatt?: boolean;
	} = $props();

	const fotoAnm = $derived(fotoAnmerkungen(kind, stichtag));
	const kurzAllergen = (id: AllergenId) => allergenName(id).replace(/\s*\(.*\)$/, '');
</script>

{#snippet allergieText()}
	<Icon name="triangle-alert" groesse="1em" /> Allergie: {kind.notfall.allergene
		.map(kurzAllergen)
		.join(', ')}
{/snippet}

<ul class="marken" aria-label="Auf einen Blick">
	{#if ohneElternKonto}
		<li class="mit-info">
			<span class="marke">{wortschatz.ohneElternKonto.name}</span>
			<Erklaerung begriff="ohneElternKonto" />
		</li>
	{/if}
	{#if gesundheit && kind.notfall.allergene.length}
		<li>
			{#if zumStammblatt}
				<a
					class="marke warnung allergie-chip"
					href="{resolve('/leitung/gruppe/[kind]', { kind: kind.id })}#notfall"
					>{@render allergieText()}</a
				>
			{:else}
				<a class="marke warnung allergie-chip" href="#notfall">{@render allergieText()}</a>
			{/if}
		</li>
	{/if}
	{#if widerrufBis}
		<li class="marke vorschlag">✎ Widerruf läuft bis {widerrufBis}</li>
	{/if}
	<li class="marke">{fotosMarke(fotoStand(kind, stichtag), fotoAnm.length > 0)}</li>
	{#each fotoAnm as a (a.seite)}
		<li class="marke foto-anmerkung" title="Anmerkung zur Foto-Zustimmung">„{a.text}“</li>
	{/each}
	{#if kind.erlaubnisse.alleinHeim === true}
		<li class="marke">Allein heim: ja</li>
	{/if}
	{#if wechselZiel}
		<li class="marke">Wechsel zu {wechselZiel} vorgeschlagen</li>
	{/if}
	{#if vorschlaege}
		<li class="marke vorschlag">
			{vorschlaege}
			{vorschlaege === 1 ? 'Vorschlag offen' : 'Vorschläge offen'}
		</li>
	{/if}
</ul>

<style>
	.marken {
		list-style: none;
		margin: -6px 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.foto-anmerkung {
		max-width: 100%;
		font-style: italic;
		font-weight: 700 !important;
		white-space: normal;
	}
	.marke {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		padding: var(--abstand-1) 11px;
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--farbe-petrol-900);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.mit-info {
		display: inline-flex;
		align-items: center;
	}
	.marke.warnung {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	/* Tippfläche 44 px, ohne den Chip optisch zu vergrößern. */
	.allergie-chip {
		position: relative;
		text-decoration: none;
	}
	.allergie-chip::after {
		content: '';
		position: absolute;
		inset: -12px 0;
	}
	.marke.vorschlag {
		background: var(--vorschlag-flaeche);
		color: var(--vorschlag-text);
		border: 1.5px dashed var(--vorschlag-rand);
		padding: 2.5px 9.5px; /* 1,5-px-Strichelrand ausgeglichen, gleich groß wie die anderen Marken */
	}
	/* Im Dunkeln wird die Fläche dunkel; die feste Rohfarbe wäre dort unlesbar (Kontrast-Scan 11.12.). */
	:global(:root[data-modus='dunkel']) .marke:not(.warnung, .vorschlag) {
		color: var(--text-stark);
	}
</style>
