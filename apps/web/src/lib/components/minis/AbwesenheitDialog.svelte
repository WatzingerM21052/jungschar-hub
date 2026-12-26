<script lang="ts">
	import type { Handlung } from '#lib/echt/minis.svelte.ts';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import type { PlanGottesdienst } from '#lib/demo/minis.ts';
	import { ersatzVorschau } from '#lib/demo/minisAktionen.svelte.ts';
	import { bestaetigteExtrasIm, type ExtraSicht } from '#lib/demo/minisExtras.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';

	/*
	 * „Abwesenheit eintragen“ auf /minis (mittel): Kind, von, bis; darunter die
	 * Gottesdienste, für die dann Ersatz gesucht wird. Geöffnet wird über
	 * `oeffnen(kind)` (bind:this), gespeichert in der Seite: Sie fragt nach,
	 * wenn das Kind an den Tagen schon bei einem Extra-Dienst bestätigt ist
	 * (Nachtrag F2, `konflikte`).
	 */
	let {
		minis,
		mehrereMinis,
		fuerKind,
		name,
		heute,
		gottesdienste,
		speichern
	}: {
		/** Die eigenen aktiven Minis. */
		minis: string[];
		/** Mehrere eigene Kinder (auch ehemalige): dann mit Auswahl „Für wen?“. */
		mehrereMinis: boolean;
		fuerKind: boolean;
		name: (id: string | undefined) => string;
		heute: string;
		gottesdienste: PlanGottesdienst[];
		speichern: (kind: string, von: string, bis: string, konflikte: ExtraSicht[]) => Handlung;
	} = $props();

	const gd = (id: string) => gottesdienste.find((g) => g.id === id);
	const wann = (g: PlanGottesdienst) => `${formatTag(g.start)} · ${formatUhrzeit(g.start)}`;

	let zeitraumOffen = $state(false);
	let zeitraumMini = $state('');
	let zeitraumVon = $state('');
	let zeitraumBis = $state('');
	let zeitraumFehler = $state('');
	const zeitraumFuer = $derived(minis.includes(zeitraumMini) ? zeitraumMini : (minis[0] ?? ''));
	const vorschau = $derived(
		zeitraumVon && zeitraumBis && zeitraumFuer
			? ersatzVorschau(zeitraumFuer, zeitraumVon, zeitraumBis)
			: []
	);
	/*
	 * Nachtrag F2: Ist das Kind an diesen Tagen bei einem Extra-Dienst schon
	 * bestätigt, sagt der Dialog es vorher. Eintragen geht trotzdem; dann wird
	 * der Platz wieder frei (`zeitraumMitExtras`).
	 */
	const extraKonflikte = $derived(
		zeitraumVon && zeitraumBis && zeitraumFuer && zeitraumVon <= zeitraumBis
			? bestaetigteExtrasIm(zeitraumFuer, zeitraumVon, zeitraumBis)
			: []
	);

	export function oeffnen(kind = minis[0] ?? '') {
		zeitraumMini = kind;
		zeitraumVon = '';
		zeitraumBis = '';
		zeitraumFehler = '';
		zeitraumOffen = true;
	}
	let eintragen: Handlung | undefined;
	function zeitraumPruefen(): boolean {
		zeitraumFehler =
			!zeitraumVon || !zeitraumBis
				? 'Bitte „von“ und „bis“ ausfüllen.'
				: zeitraumVon > zeitraumBis
					? '„Bis“ darf nicht vor „von“ liegen.'
					: '';
		return !zeitraumFehler;
	}
</script>

<Bestaetigung
	bind:offen={zeitraumOffen}
	rueckmeldung="kalender"
	titel="Abwesenheit eintragen"
	groesse="mittel"
	icon="calendar-x"
	erklaerung="Urlaub, Skikurs, Prüfungen: In dieser Zeit wird niemand eingeteilt."
	bestaetigenText="Eintragen"
	pruefen={zeitraumPruefen}
	absenden={async () => {
		eintragen = speichern(zeitraumFuer, zeitraumVon, zeitraumBis, extraKonflikte);
		return eintragen.absenden?.();
	}}
	onbestaetigen={() => eintragen?.onaktion()}
>
	<div class="felder">
		{#if mehrereMinis}
			<div class="feld">
				<span aria-hidden="true">Für wen?</span>
				<Klappwahl
					aria-label="Für wen?"
					art="feld"
					wert={zeitraumMini}
					optionen={minis.map((mini) => ({ wert: mini, text: name(mini) }))}
					onwahl={(w) => (zeitraumMini = w)}
				/>
			</div>
		{:else if fuerKind}
			<p class="dialog-text">Für {name(minis[0])}</p>
		{/if}
		<div class="von-bis">
			<label class="feld">
				<span>Von</span>
				<input type="date" bind:value={zeitraumVon} min={heute} />
			</label>
			<label class="feld">
				<span>Bis</span>
				<input type="date" bind:value={zeitraumBis} min={zeitraumVon || heute} />
			</label>
		</div>
		{#if zeitraumFehler}<p class="fehler" role="alert">{zeitraumFehler}</p>{/if}
		{#if vorschau.length}
			<InfoBox art="achtung" titel="Dafür wird Ersatz gesucht">
				<ul class="ersatz">
					{#each vorschau as v (v.id)}
						{@const g = gd(v.gottesdienstId)}
						{#if g}<li>{wann(g)} · {g.titel}</li>{/if}
					{/each}
				</ul>
			</InfoBox>
		{/if}
	</div>
</Bestaetigung>

<style>
	input[type='date'] {
		font: inherit;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		max-width: 100%;
	}
	.dialog-text {
		margin: 0 0 var(--abstand-2);
	}
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.von-bis {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-3);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-weight: 700;
		color: var(--text);
		min-width: 0;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 700;
	}
	.ersatz {
		margin: 0;
		padding-left: 1.2em;
	}
</style>
