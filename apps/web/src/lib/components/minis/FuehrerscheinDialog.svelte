<script lang="ts">
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { fuehrerscheinPunkte, punkteSetzen } from '#lib/demo/minisFuehrerschein.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		FUEHRERSCHEIN,
		PUNKT_MEHR_MAX,
		PUNKT_TEXT_MAX,
		PUNKTE_MAX,
		punkteGeprueft,
		type FuehrerscheinPunkt
	} from '#lib/minis/fuehrerschein.ts';

	/* Punkte im Mini-Führerschein ändern (Entscheidung 0046). Gilt für alle Neulinge. */
	let { offen = $bindable(false) }: { offen?: boolean } = $props();

	const uid = $props.id();
	let punkte = $state<FuehrerscheinPunkt[]>([]);
	/** Aufgeklappt ist immer nur ein Punkt. */
	let auf = $state<string | null>(null);
	let fehler = $state('');
	let liste = $state<HTMLElement>();
	$effect.pre(() => {
		if (!offen) return;
		punkte = fuehrerscheinPunkte().map((p) => ({ ...p }));
		auf = null;
		fehler = '';
	});
	const standard = $derived(JSON.stringify(punkte) === JSON.stringify(FUEHRERSCHEIN));

	async function neu() {
		const id = crypto.randomUUID();
		punkte.push({ id, text: '', mehr: '' });
		auf = id;
		await tick();
		liste?.querySelector<HTMLInputElement>(`#${CSS.escape(`${uid}-${id}`)} input`)?.focus();
	}
	function schieben(i: number, um: -1 | 1) {
		const [p] = punkte.splice(i, 1);
		punkte.splice(i + um, 0, p);
	}
	function pruefen() {
		const g = punkteGeprueft(punkte);
		fehler = typeof g === 'string' ? g : '';
		if (fehler) auf = punkte.find((p) => !p.text.trim())?.id ?? auf;
		return !fehler;
	}
	function speichern() {
		const umkehr = punkteSetzen($state.snapshot(punkte));
		if (umkehr) melden('Mini-Führerschein geändert.', { rueckgaengig: umkehr });
	}
</script>

<Bestaetigung
	bind:offen
	titel="Mini-Führerschein"
	icon="sparkles"
	erklaerung="Tippe einen Punkt an, um ihn zu ändern. Gilt für alle Neulinge."
	groesse="mittel"
	bestaetigenText="Speichern"
	rueckmeldung="speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<ol bind:this={liste}>
		{#each punkte as p, i (p.id)}
			<li id="{uid}-{p.id}">
				<button
					type="button"
					class="zeile"
					aria-expanded={auf === p.id}
					onclick={() => (auf = auf === p.id ? null : p.id)}
				>
					<span class="nr" aria-hidden="true">{i + 1}</span>
					<strong>{p.text || 'Neuer Punkt'}</strong>
					<Icon name={auf === p.id ? 'chevron-up' : 'chevron-down'} groesse={18} />
				</button>
				{#if auf === p.id}
					<div class="felder">
						<label
							>Name<input
								type="text"
								maxlength={PUNKT_TEXT_MAX}
								bind:value={p.text}
								aria-invalid={fehler && !p.text.trim() ? 'true' : undefined}
							/></label
						>
						<label
							>Kurz erklärt (freiwillig)<input
								type="text"
								maxlength={PUNKT_MEHR_MAX}
								bind:value={p.mehr}
							/></label
						>
						<div class="knoepfe">
							<Knopf aria-label="Nach oben" disabled={i === 0} onclick={() => schieben(i, -1)}
								><Icon name="arrow-up" groesse={18} /></Knopf
							>
							<Knopf
								aria-label="Nach unten"
								disabled={i === punkte.length - 1}
								onclick={() => schieben(i, 1)}><Icon name="arrow-down" groesse={18} /></Knopf
							>
							<Knopf variante="gefahr" onclick={() => punkte.splice(i, 1)}>Entfernen</Knopf>
						</div>
					</div>
				{/if}
			</li>
		{/each}
	</ol>
	<div class="knoepfe">
		<Knopf onclick={() => void neu()} disabled={punkte.length >= PUNKTE_MAX}
			><Icon name="plus" groesse={18} />Punkt dazu</Knopf
		>
		{#if !standard}
			<Knopf variante="leise" onclick={() => (punkte = FUEHRERSCHEIN.map((p) => ({ ...p })))}
				>Standard nehmen</Knopf
			>
		{/if}
	</div>
	{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
</Bestaetigung>

<style>
	ol {
		margin: 0 0 var(--abstand-3);
		padding: 0;
		list-style: none;
	}
	li {
		border-bottom: 1px solid var(--farbe-linie);
	}
	.zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 48px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.zeile strong {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.nr {
		width: 1.6em;
		color: var(--text-leise);
		font-variant-numeric: tabular-nums;
		text-align: right;
	}
	.felder {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-2) 0 var(--abstand-4);
	}
	label {
		display: grid;
		gap: 4px;
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	input {
		width: 100%;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 400;
	}
	.zeile:focus-visible,
	input:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.fehler {
		margin: var(--abstand-3) 0 0;
		color: var(--warnung);
	}
</style>
