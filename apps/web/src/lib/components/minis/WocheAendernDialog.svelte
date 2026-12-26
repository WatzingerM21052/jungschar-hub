<script lang="ts">
	import { geraet } from '#lib/testraum/art.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import {
		hinweisText,
		MINDESTENS_JE_WOCHE,
		wochenHinweise,
		type Dienstwoche,
		type Mini
	} from '#lib/minis/dienstwochen.ts';
	import { minisSortiert } from '#lib/minis/sortierung.ts';

	/*
	 * „Woche ändern“ für eine veröffentlichte, noch nicht begonnene Woche
	 * (P9f2c, Issue #145). Aufbau wie „Woche anpassen“ im Entwurf: Schalter
	 * „Woche für alle“, Häkchen je Mini mit Marke „abwesend“, live die
	 * Hinweise (zu wenige, kein Obermini, mehr als vorher). Dazu der Satz,
	 * dass die betroffenen Familien eine Meldung bekommen.
	 */
	let {
		offen = $bindable(false),
		woche,
		titel,
		minis,
		abwesend,
		onuebernehmen
	}: {
		offen?: boolean;
		woche: Dienstwoche;
		/** z. B. „Woche 6.–12. Dezember ändern“. */
		titel: string;
		minis: readonly Mini[];
		abwesend: (id: string) => boolean;
		onuebernehmen: (auswahl: string[], alle: boolean) => void;
	} = $props();

	const uid = $props.id();
	// Beim Öffnen übernimmt der Aufrufer per {#key} eine frische Instanz.
	// svelte-ignore state_referenced_locally
	let auswahl = $state<string[]>([...woche.minis]);
	// svelte-ignore state_referenced_locally
	let fuerAlle = $state(!!woche.alle);
	let leerGefragt = $state(false);

	const alphabetisch = $derived(minisSortiert(minis));
	// Maß „mehr als geplant“: so viele fixe Minis wie bisher in der Woche.
	const vorher = $derived(
		woche.minis.filter((id) => minis.some((m) => m.id === id && !m.inVorbereitung)).length
	);
	const hinweise = $derived(
		fuerAlle ? [] : wochenHinweise({ minis: auswahl }, minis, Math.max(vorher, MINDESTENS_JE_WOCHE))
	);
	const fixe = $derived(
		auswahl.filter((id) => minis.some((m) => m.id === id && !m.inVorbereitung)).length
	);
	const leer = $derived(!fuerAlle && auswahl.length === 0);

	function umschalten(id: string, an: boolean) {
		auswahl = an ? [...auswahl, id] : auswahl.filter((x) => x !== id);
		leerGefragt = false;
	}
	function pruefen(): boolean {
		if (!leer || leerGefragt) return true;
		leerGefragt = true;
		return false;
	}
</script>

<Bestaetigung
	bind:offen
	rueckmeldung="plan"
	{titel}
	groesse="mittel"
	icon="users"
	bestaetigenText={leerGefragt && leer ? 'Leer übernehmen' : 'Übernehmen'}
	{pruefen}
	onbestaetigen={() => onuebernehmen(auswahl, fuerAlle)}
>
	<div class="felder">
		<InfoBox>
			Der Plan ist schon veröffentlicht. {geraet.echt
				? 'Sag den Familien, deren Kind dazukommt oder wegfällt, bitte selbst Bescheid.'
				: 'Familien, deren Kind dazukommt oder wegfällt, bekommen eine Meldung in der Glocke.'} Die Woche
			zeigt danach „geändert“.
		</InfoBox>
		<Schalter
			id="alle-{uid}"
			label="Woche für alle"
			beschreibung="Niemand wird eigens eingeteilt, alle Minis sind gebeten zu kommen."
			bind:an={fuerAlle}
		/>
		{#if !fuerAlle}
			<p class="stand" class:warnung={hinweise.length > 0} aria-live="polite">
				<Icon name={hinweise.length ? 'triangle-alert' : 'circle-check'} groesse="1em" />
				{fixe === 1 ? '1 fixer Mini' : `${fixe} fixe Minis`} gewählt{hinweise.length
					? `: ${hinweise.map((h) => hinweisText[h]).join(', ')}`
					: ', alles passt.'}
			</p>
			{#if leerGefragt && leer}
				<p class="fehler" role="alert">
					Diese Woche ist dann leer: Niemand ist eingeteilt. Wenn alle kommen sollen, „Woche für
					alle“ einschalten. Sonst noch einmal auf „Leer übernehmen“ tippen.
				</p>
			{/if}
			<fieldset>
				<legend>Wer ist in dieser Woche dran?</legend>
				{#each alphabetisch as m (m.id)}
					<label class="wahl">
						<input
							type="checkbox"
							checked={auswahl.includes(m.id)}
							onchange={(e) => umschalten(m.id, e.currentTarget.checked)}
						/>
						<span
							>{#if m.inVorbereitung}+&nbsp;{/if}{m.name}{#if m.obermini}<span
									class="obermini"
									aria-hidden="true"><Icon name="shield-check" groesse="0.85em" /></span
								><span class="vorlesen"> (Obermini)</span>{/if}{#if abwesend(m.id)}<span
									class="verhindert"><Icon name="triangle-alert" groesse="0.9em" /> abwesend</span
								>{/if}</span
						>
					</label>
				{/each}
			</fieldset>
		{/if}
	</div>
</Bestaetigung>

<style>
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	fieldset {
		display: flex;
		flex-direction: column;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: none;
	}
	legend {
		margin-bottom: var(--abstand-1);
		font-weight: 700;
	}
	.wahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: var(--text);
		cursor: pointer;
	}
	.wahl input {
		flex: none;
		width: 20px;
		height: 20px;
		accent-color: var(--akzent);
	}
	.wahl span {
		overflow-wrap: anywhere;
	}
	.obermini {
		margin-left: 4px;
		color: var(--akzent);
	}
	.verhindert {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-left: var(--abstand-2);
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--warnung);
	}
	.stand {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		margin: 0;
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--erfolg);
	}
	.stand.warnung {
		color: var(--warnung);
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 700;
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
