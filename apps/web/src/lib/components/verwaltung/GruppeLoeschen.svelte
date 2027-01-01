<script lang="ts">
	import { gruppenEmoji } from '#lib/gruppe/symbol.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { minisLaden } from '#lib/echt/minis.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { absageText, type Gruppe } from '#lib/testraum/kinder.ts';
	import { gruppeLoeschen, type GruppenWahl } from '#lib/testraum/papierkorb.ts';
	import { fristText } from '#lib/verwaltung/fristen.ts';

	/*
	 * Gruppe im echten Konto löschen. Sind Kinder darin, sagt der Admin zuerst,
	 * was mit ihnen geschieht (Entscheidung 0034).
	 */
	let {
		gruppen,
		kinderIn,
		nurIn,
		tage,
		laden
	}: {
		gruppen: Gruppe[];
		kinderIn: (id: string) => number;
		/** Kinder, die sonst in keiner Gruppe sind. */
		nurIn: (id: string) => number;
		/** So lange bleibt sie im Papierkorb. */
		tage: number;
		laden: () => Promise<void>;
	} = $props();

	const uid = $props.id();
	let offen = $state(false);
	let gruppe = $state.raw<Gruppe>();
	let anzahl = $state(0);
	let nurHier = $state(0);
	let wahl = $state<GruppenWahl | ''>('');
	let ziel = $state('');
	let versucht = $state(false);
	const ziele = $derived(gruppen.filter((g) => g.id !== gruppe?.id));

	export function oeffnen(g: Gruppe) {
		gruppe = g;
		anzahl = kinderIn(g.id);
		nurHier = nurIn(g.id);
		wahl = anzahl ? '' : 'leer';
		ziel = ziele.length === 1 ? ziele[0].id : '';
		versucht = false;
		offen = true;
	}

	/** Wer noch eine andere Gruppe hat, bleibt dort, egal was gewählt wird. */
	const woanders = $derived(anzahl - nurHier);
	const nurFuer = $derived(
		nurHier === 1 ? 'Gilt nur für das andere Kind.' : `Gilt nur für die anderen ${nurHier}.`
	);
	const optionen = $derived([
		...(ziele.length
			? [
					{
						id: 'verschieben' as const,
						text: 'In eine andere Gruppe geben',
						hilfe: woanders ? `Gilt für alle ${anzahl}.` : ''
					}
				]
			: []),
		...(nurHier
			? [
					{
						id: 'herausnehmen' as const,
						text: 'Ohne Gruppe lassen',
						hilfe: woanders ? nurFuer : ''
					},
					{
						id: 'nicht-mehr-dabei' as const,
						text: 'Nicht mehr dabei',
						hilfe: woanders ? nurFuer : ''
					}
				]
			: [
					{
						id: 'herausnehmen' as const,
						text: anzahl === 1 ? 'In der anderen Gruppe lassen' : 'In ihren anderen Gruppen lassen',
						hilfe: ''
					}
				])
	]);
	const fehler = $derived(
		!versucht
			? undefined
			: !wahl
				? 'Bitte wähle aus.'
				: wahl === 'verschieben' && !ziel
					? 'Bitte wähle eine Gruppe.'
					: undefined
	);
	function pruefen() {
		versucht = true;
		if (!fehler) return true;
		const feld = wahl
			? document.getElementById(`ziel-${uid}`)
			: document.querySelector<HTMLElement>(`#wahl-${uid} input`);
		feld?.focus();
		return false;
	}
	async function absenden() {
		if (!gruppe || !wahl) return;
		const { id, name, stand, minis } = gruppe;
		const e = await gruppeLoeschen({
			id,
			stand,
			kinder: anzahl,
			wahl,
			...(wahl === 'verschieben' ? { ziel } : {})
		});
		if (e.art !== 'ok') {
			if (e.art === 'inzwischen-geaendert') await laden();
			return absageText(e);
		}
		melden(`${name} ist ${anzahl ? 'aufgelöst' : 'gelöscht'}.`);
		if (minis) void minisLaden();
		await laden();
	}
</script>

<Bestaetigung
	bind:offen
	titel="{gruppe?.name} {anzahl ? 'auflösen' : 'löschen'}?"
	bestaetigenText={anzahl ? 'Auflösen' : 'Löschen'}
	gefaehrlich
	{pruefen}
	{absenden}
>
	{#if anzahl}
		<fieldset id="wahl-{uid}" aria-describedby={fehler ? `fehler-${uid}` : undefined}>
			<legend
				>{anzahl === 1
					? 'Was passiert mit dem Kind?'
					: `Was passiert mit den ${anzahl} Kindern?`}</legend
			>
			{#if woanders && nurHier}
				<p class="bleiben">
					{woanders === 1 ? '1 davon ist' : `${woanders} davon sind`} auch in einer anderen Gruppe und
					{woanders === 1 ? 'bleibt' : 'bleiben'} dort.
				</p>
			{/if}
			{#each optionen as o (o.id)}
				<label class="option">
					<input type="radio" name="wahl-{uid}" value={o.id} bind:group={wahl} />
					<span
						><strong>{o.text}</strong>{#if o.hilfe}<small>{o.hilfe}</small>{/if}</span
					>
				</label>
				{#if o.id === 'verschieben' && wahl === 'verschieben'}
					<div class="ziel">
						<label for="ziel-{uid}">Neue Gruppe</label>
						<Klappwahl
							id="ziel-{uid}"
							art="feld"
							wert={ziel}
							platzhalter="Bitte wählen"
							aria-invalid={fehler ? 'true' : undefined}
							aria-describedby={fehler ? `fehler-${uid}` : undefined}
							optionen={ziele.map((g) => ({
								wert: g.id,
								text: `${gruppenEmoji(g.symbol)} ${g.name}`
							}))}
							onwahl={(w) => (ziel = w)}
						/>
					</div>
				{/if}
			{/each}
			{#if fehler}<p class="fehler" id="fehler-{uid}" role="alert">{fehler}</p>{/if}
		</fieldset>
	{/if}
	<p class="frist">
		{tage === 0 ? 'Die Gruppe ist sofort endgültig weg.' : `Die Gruppe bleibt ${fristText(tage)}.`}
	</p>
</Bestaetigung>

<style>
	fieldset {
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
		margin: 0 0 var(--abstand-3);
		padding: 0;
		border: none;
	}
	legend {
		margin-bottom: var(--abstand-2);
		padding: 0;
		font-weight: 700;
	}
	.option {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 48px;
		padding: var(--abstand-2) var(--abstand-4);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		cursor: pointer;
	}
	.option:has(:checked) {
		border-color: var(--akzent);
		box-shadow: inset 0 0 0 1px var(--akzent);
	}
	.option:has(:focus-visible) {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	.option input {
		flex: none;
		width: 20px;
		height: 20px;
		margin: 0;
		accent-color: var(--akzent);
		outline: none;
	}
	.option span,
	.ziel {
		display: grid;
		gap: var(--abstand-1);
	}
	small {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.ziel label {
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	p {
		margin: 0;
	}
	.bleiben {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.fehler {
		color: var(--warnung);
		font-size: var(--text-mittel);
		font-weight: 700;
	}
</style>
