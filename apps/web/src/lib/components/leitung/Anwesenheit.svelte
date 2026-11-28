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
		alleAbwesend,
		alleAnwesend,
		anwesenheitUmschalten,
		demo,
		glRechtFehlt
	} from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit, mehrzahl } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { anzeigeNamen } from '#lib/namen.ts';

	/*
	 * Anwesenheit abhaken (Spez. §4.1/§4.3): Jeder Haken speichert sofort, ein
	 * zweiter Tipp nimmt ihn zurück. Kein Speichern-Knopf, keine Rückfrage.
	 * Rework P12a (Brief §11.3): oben „Alle auswählen“ und „Alle abwählen“
	 * (mit Rückgängig), ab 12 Kindern eine Suche; bei aktiver Suche betreffen
	 * die Knöpfe nur die Treffer und sagen das auch.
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

	const SUCHE_AB = 12;
	const uid = $props.id();
	let suche = $state('');
	const mitSuche = $derived(kinder.length >= SUCHE_AB);
	const begriff = $derived(mitSuche ? suche.trim().toLowerCase() : '');
	const sichtbar = $derived(
		begriff
			? kinder.filter((k) => (namen.get(k.id) ?? k.vorname).toLowerCase().includes(begriff))
			: kinder
	);
	const daSichtbar = $derived(sichtbar.filter((k) => anwesend.includes(k.id)).length);
	const trefferText = $derived(
		sichtbar.length === 1 ? '1 Treffer' : `Alle ${sichtbar.length} Treffer`
	);

	function wofuer(t: KalenderTermin) {
		return `${aktion ? `${t.titel}, ` : ''}${formatTag(t.start)}`;
	}
	function alleAuswaehlen() {
		if (!termin) return;
		const ids = sichtbar.map((k) => k.id);
		const umkehr = alleAnwesend(terminId, ids, heute);
		if (!umkehr) return;
		// Fix M-5: die tatsächlich eingetragenen Kinder zählen, nicht die Liste.
		const da = demo.anwesenheit[terminId] ?? [];
		const n = ids.filter((id) => da.includes(id)).length;
		const wer = begriff ? trefferText : `Alle ${n} Kinder`;
		melden(
			n === ids.length
				? `${wer} für ${wofuer(termin)} eingetragen.`
				: `${n} von ${ids.length} Kindern für ${wofuer(termin)} eingetragen.`,
			{ rueckgaengig: umkehr }
		);
	}
	function alleAbwaehlen() {
		if (!termin) return;
		const ids = sichtbar.map((k) => k.id);
		const vorher = new Set(anwesend);
		const umkehr = alleAbwesend(terminId, ids, heute);
		if (!umkehr) return;
		const da = demo.anwesenheit[terminId] ?? [];
		const n = ids.filter((id) => vorher.has(id) && !da.includes(id)).length;
		const wer = begriff ? mehrzahl(n, 'Treffer', 'Treffer') : mehrzahl(n, 'Kind', 'Kinder');
		melden(`${wer} für ${wofuer(termin)} ausgetragen.`, {
			rueckgaengig: umkehr
		});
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
			<legend class="unsichtbar">
				{aktion ? `Wer war bei ${aktion.termin.titel} da?` : 'Wer war da?'}
			</legend>
			<div class="kopf">
				<p class="frage" aria-hidden="true">
					{aktion ? `Wer war bei ${aktion.termin.titel} da?` : 'Wer war da?'}
					<span class="zaehler" class:alle={kinder.length > 0 && anwesend.length === kinder.length}
						>{#if kinder.length > 0 && anwesend.length === kinder.length}<Icon
								name="check"
								groesse="1em"
							/>{/if}{anwesend.length} von {kinder.length} da</span
					>
				</p>
				{#if !gesperrt}
					<div class="sammel">
						<Knopf
							disabled={sichtbar.length === 0 || daSichtbar === sichtbar.length}
							onclick={alleAuswaehlen}
							>{begriff ? `${trefferText} auswählen` : 'Alle auswählen'}</Knopf
						>
						<Knopf disabled={daSichtbar === 0} onclick={alleAbwaehlen}
							>{begriff ? `${trefferText} abwählen` : 'Alle abwählen'}</Knopf
						>
					</div>
				{/if}
			</div>

			{#if mitSuche && !gesperrt}
				<div class="suche">
					<label class="unsichtbar" for="anw-suche-{uid}">Kind suchen</label>
					<Icon name="search" groesse={18} />
					<input
						id="anw-suche-{uid}"
						type="search"
						placeholder="Kind suchen"
						autocomplete="off"
						bind:value={suche}
					/>
				</div>
				<p class="unsichtbar" aria-live="polite">
					{#if begriff}{mehrzahl(sichtbar.length, 'Treffer', 'Treffer')} von {kinder.length}{/if}
				</p>
			{/if}

			{#if begriff && sichtbar.length === 0}
				<p class="leise">Kein Kind passt zu „{suche.trim()}“.</p>
			{:else}
				<div class="kinder">
					{#each sichtbar as kind (kind.id)}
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
			{/if}
		</fieldset>

		{#if gesperrt}
			<NichtFreigeschaltet />
		{:else}
			<p class="leise" role="status">
				{terminId in demo.anwesenheit
					? 'Gespeichert. Jede Änderung wird sofort übernommen.'
					: 'Noch nicht eingetragen. Ein Haken speichert sofort.'}
			</p>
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
	.kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2) var(--abstand-4);
		margin-bottom: var(--abstand-3);
	}
	.frage {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		align-items: baseline;
		margin: 0;
		font-weight: 700;
		font-size: 14px;
	}
	.zaehler {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		transition:
			background-color 0.2s,
			color 0.2s;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--navigation);
		font-variant-numeric: tabular-nums;
	}
	.sammel {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		margin-bottom: var(--abstand-3);
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 40px;
		border: 0;
		background: transparent;
		color: var(--text);
		font: inherit;
	}
	.suche input:focus {
		outline: none;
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
	/* Weicher Farbwechsel beim Abhaken; bewusst keine eigene Szene je Kind. */
	.kind {
		transition:
			background-color 0.15s,
			border-color 0.15s,
			color 0.15s;
	}
	/* Alle da: Der Zähler wird grün, der Haken springt kurz auf. */
	.zaehler.alle {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.zaehler.alle :global(svg) {
		animation: alle-da 0.4s cubic-bezier(0.3, 1.6, 0.5, 1);
	}
	@keyframes alle-da {
		from {
			opacity: 0;
			scale: 0.3;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.kind,
		.zaehler {
			transition: none;
		}
		.zaehler.alle :global(svg) {
			animation: none;
		}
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
