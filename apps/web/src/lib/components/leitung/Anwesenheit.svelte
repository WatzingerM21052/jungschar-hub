<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { untrack } from 'svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import type { Kind, Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import { kinderDerGruppe } from '#lib/demo/auswahl.svelte.ts';
	import { demoStichtag, type KalenderTermin } from '#lib/demo/termine.ts';
	import {
		alleAnwesend,
		anwesenheitUmschalten,
		demo,
		glRechtFehlt
	} from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { anzeigeNamen } from '#lib/namen.ts';

	/*
	 * Anwesenheit abhaken (Spez. §4.1/§4.3): Jeder Haken speichert sofort, ein
	 * zweiter Tipp nimmt ihn zurück. Kein Speichern-Knopf, keine Rückfrage.
	 *
	 * Paket 5c: Mit `aktion` statt `gruppe` für genau einen Aktionstermin und
	 * die Kinder einer Einteilung (Gruppenseite, „Für Aktionen eingeteilt“).
	 * Dann ohne Auswahl der Stunde; was jemand abhaken darf, prüfen
	 * `anwesenheitUmschalten` und `alleAnwesend` selbst.
	 */
	let {
		gruppe,
		aktion
	}:
		| { gruppe: Verwaltungsgruppe; aktion?: undefined }
		| { gruppe?: undefined; aktion: { termin: KalenderTermin; kinder: Kind[] } } = $props();
	const kinder = $derived(aktion ? aktion.kinder : kinderDerGruppe(gruppe!.id));
	// Ohne Recht „Anwesenheit“ (Paket 5b Task 6) nur lesen: keine Haken, kein „Alle da“.
	const gesperrt = $derived(glRechtFehlt('anwesenheit'));

	const heute = demoStichtag(tagSchluessel(new Date()));
	const namen = $derived(anzeigeNamen(kinder));

	// Gruppenstunden bis heute, die jüngste zuerst.
	const stunden = $derived(
		aktion
			? [aktion.termin]
			: demo.termine
					.filter((t) => t.gruppe === gruppe!.id && t.start.slice(0, 10) <= heute)
					.sort((a, b) => b.start.localeCompare(a.start))
	);
	// Vorauswahl einmal beim Öffnen: jüngste Stunde ohne Eintrag, sonst die jüngste.
	// Nicht nach jedem Haken neu berechnen, sonst springt die Ansicht weg.
	let terminId = $state(
		untrack(() => (stunden.find((t) => !(t.id in demo.anwesenheit)) ?? stunden[0])?.id ?? '')
	);
	const termin = $derived(stunden.find((t) => t.id === terminId));
	const anwesend = $derived(demo.anwesenheit[terminId] ?? []);

	function alleDa() {
		if (!termin) return;
		const umkehr = alleAnwesend(
			terminId,
			kinder.map((k) => k.id),
			heute
		);
		if (!umkehr) return;
		// Fix M-5: die tatsächlich eingetragenen Kinder zählen, nicht die Liste.
		const da = demo.anwesenheit[terminId] ?? [];
		const n = kinder.filter((k) => da.includes(k.id)).length;
		const wofuer = `${aktion ? `${termin.titel}, ` : ''}${formatTag(termin.start)}`;
		melden(
			n === kinder.length
				? `Alle ${n} Kinder für ${wofuer} eingetragen.`
				: `${n} von ${kinder.length} Kindern für ${wofuer} eingetragen.`,
			{ rueckgaengig: umkehr }
		);
	}
</script>

{#if stunden.length === 0}
	<Leer titel="Noch keine Gruppenstunde" text="Nach der ersten Stunde kannst du hier abhaken." />
{:else}
	<div class="karte">
		{#if !aktion}<label class="feld">
				<span>Gruppenstunde</span>
				<select bind:value={terminId}>
					{#each stunden as t (t.id)}
						<option value={t.id}
							>{formatTag(t.start)}, {formatUhrzeit(t.start)} · {t.titel}{t.id in demo.anwesenheit
								? ''
								: ' (offen)'}</option
						>
					{/each}
				</select>
			</label>{/if}

		<fieldset>
			<legend>
				{aktion ? `Wer war bei ${aktion.termin.titel} da?` : 'Wer war da?'}
				<span class="zaehler">{anwesend.length} von {kinder.length}</span>
			</legend>
			<div class="kinder">
				{#each kinder as kind (kind.id)}
					{#if gesperrt}
						<span class="kind nur-lesen" class:da={anwesend.includes(kind.id)}
							>{#if anwesend.includes(kind.id)}<Icon name="check" groesse="1em" />{:else}–{/if}
							{namen.get(kind.id)}<span class="unsichtbar"
								>{anwesend.includes(kind.id) ? ': war da' : ': nicht da'}</span
							></span
						>
					{:else}
						<label class="kind" class:da={anwesend.includes(kind.id)}>
							<input
								type="checkbox"
								checked={anwesend.includes(kind.id)}
								onchange={() => anwesenheitUmschalten(terminId, kind.id, heute)}
							/>
							{namen.get(kind.id)}
						</label>
					{/if}
				{/each}
			</div>
		</fieldset>

		{#if gesperrt}
			<NichtFreigeschaltet />
		{:else}
			<div class="fuss">
				<Knopf onclick={alleDa}>Alle da</Knopf>
				<p class="leise" role="status">
					{terminId in demo.anwesenheit
						? 'Gespeichert. Jede Änderung wird sofort übernommen.'
						: 'Noch nicht eingetragen. Ein Haken speichert sofort.'}
				</p>
			</div>
		{/if}
	</div>
{/if}

<style>
	.karte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		padding: var(--abstand-4);
		background: var(--flaeche);
		border-radius: var(--radius-gross);
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		font-weight: 700;
		font-size: 14px;
	}
	select {
		font: inherit;
		font-weight: 400;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		width: 100%;
		min-width: 0;
		text-overflow: ellipsis;
	}
	fieldset {
		border: none;
		margin: 0;
		padding: 0;
	}
	legend {
		display: flex;
		gap: var(--abstand-2);
		align-items: baseline;
		font-weight: 700;
		font-size: 14px;
		padding: 0 0 var(--abstand-2);
	}
	.zaehler {
		font-weight: 400;
		color: var(--text-leise);
	}
	.kinder {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.kind {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4) 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		font-weight: 700;
		cursor: pointer;
	}
	.kind.da {
		border-color: var(--akzent);
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.kind input {
		width: 18px;
		height: 18px;
		margin: 0;
		accent-color: var(--akzent);
	}
	.kind:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.fuss {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-3);
	}
	.leise {
		margin: 0;
		font-size: 14px;
		color: var(--text-leise);
	}
	.nur-lesen {
		cursor: default;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
