<script lang="ts" module>
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/** „12.12.2026“, bei mehreren Tagen „07.11.2026 – 08.11.2026“. */
	export function zeitraumText(von: string, bis: string): string {
		return von === bis ? datumText(von) : `${datumText(von)} – ${datumText(bis)}`;
	}
</script>

<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import {
		einteilbareAktionen,
		einteilungAnlegen,
		einteilungenVon,
		VORLAUF_MAX,
		VORLAUF_STANDARD,
		vorlaufGueltig
	} from '#lib/demo/einteilungAktionen.svelte.ts';
	import { tagPlus } from '#lib/leitung.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { Person } from '#lib/verwaltung/modell.ts';
	import { untrack } from 'svelte';

	/*
	 * „Für eine Aktion einteilen…“ (Paket 5b Task 6, Spez. §1): Die Verwaltung
	 * teilt eine GL für eine Aktion mit Anmeldungen ein. Dann sieht die GL die
	 * Stammblätter der angemeldeten Kinder, aber nur während der Aktion.
	 * Paket 5c: dazu ein Vorlauf (0–30 Tage, vorausgewählt 7), ab dem die
	 * Einteilung schon gilt, zur Vorbereitung. Der Satz unten nennt das Datum.
	 * Aktionen, für die die Person schon eingeteilt ist, stehen nicht zur Wahl
	 * (`einteilungAnlegen` gäbe dort `null`).
	 */
	let {
		person,
		stichtag,
		offen = $bindable(false)
	}: { person: Person; stichtag: string; offen?: boolean } = $props();

	const uid = $props.id();
	const einteilbar = $derived(einteilbareAktionen(stichtag));
	const aktionen = $derived(
		einteilbar.filter((t) => !einteilungenVon(person.id).some((e) => e.aktionId === t.id))
	);
	const leer = $derived(aktionen.length === 0);
	// Gibt es Aktionen, ist die Person aber schon überall eingeteilt, sagt das der Leertext.
	const leerText = $derived(
		einteilbar.length > 0
			? `${person.name} ist schon für alle Aktionen mit Anmeldungen eingeteilt.`
			: 'Gerade gibt es keine Aktion mit Anmeldungen.'
	);

	let ziel = $state('');
	let vorlauf = $state<number | null>(VORLAUF_STANDARD);
	let versucht = $state(false);
	const fehler = $derived(versucht && !ziel ? 'Bitte wähle eine Aktion.' : undefined);
	const vorlaufOk = $derived(vorlauf !== null && vorlaufGueltig(vorlauf));
	const vorlaufFehler = $derived(
		versucht && !vorlaufOk ? `Bitte gib eine ganze Zahl von 0 bis ${VORLAUF_MAX} ein.` : undefined
	);
	// Ab wann die Einteilung gilt: Starttag der gewählten Aktion minus Vorlauf.
	const gewaehlt = $derived(aktionen.find((t) => t.id === ziel));
	const abDatum = $derived(
		gewaehlt && vorlaufOk ? datumText(tagPlus(gewaehlt.start.slice(0, 10), -vorlauf!)) : undefined
	);

	// Nur beim Öffnen vorbelegen: Ändern sich danach die Aktionen (z. B. eine
	// neue Anmeldung), springt die Auswahl nicht zurück (Gesamt-Review F6).
	$effect(() => {
		if (!offen) return;
		untrack(() => {
			versucht = false;
			vorlauf = VORLAUF_STANDARD;
			ziel = aktionen.length === 1 ? aktionen[0].id : '';
		});
	});

	const kinderText = (n: number) => `${n} ${n === 1 ? 'Kind' : 'Kinder'} angemeldet`;

	function pruefen(): boolean {
		if (leer) return true;
		versucht = true;
		if (!ziel) {
			document.querySelector<HTMLInputElement>(`#aktionen-${uid} input`)?.focus();
			return false;
		}
		if (!vorlaufOk) {
			document.getElementById(`vorlauf-${uid}`)?.focus();
			return false;
		}
		return true;
	}

	function einteilen() {
		if (leer) return;
		const titel = aktionen.find((t) => t.id === ziel)?.titel ?? '';
		if (vorlauf !== null && einteilungAnlegen(person.id, ziel, vorlauf))
			melden(`${person.name} ist für ${titel} eingeteilt.`);
		else melden('Das war nicht möglich.');
	}
</script>

<Bestaetigung
	bind:offen
	rueckmeldung={leer ? undefined : 'speichern'}
	titel="{person.name} für eine Aktion einteilen"
	bestaetigenText={leer ? 'Verstanden' : 'Einteilen'}
	{pruefen}
	onbestaetigen={einteilen}
>
	{#if leer}
		<Leer titel={leerText} />
	{:else}
		<div class="inhalt">
			<fieldset
				id="aktionen-{uid}"
				class="ziele"
				aria-describedby={fehler ? `aktionen-${uid}-fehler` : undefined}
			>
				<legend>Aktion</legend>
				{#each aktionen as t (t.id)}
					<label class="ziel" class:gewaehlt={ziel === t.id}>
						<input type="radio" name="aktion-{uid}" value={t.id} bind:group={ziel} />
						<span class="ziel-name">{t.titel}</span>
						<span class="ziel-info"
							>{zeitraumText(t.start.slice(0, 10), (t.ende ?? t.start).slice(0, 10))} · {kinderText(
								t.fuer?.length ?? 0
							)}</span
						>
					</label>
				{/each}
				{#if fehler}<span class="fehler" id="aktionen-{uid}-fehler">{fehler}</span>{/if}
			</fieldset>
			<Feld
				id="vorlauf-{uid}"
				label="Vorlauf in Tagen"
				pflicht
				hilfe="So viele Tage vor dem Start sieht {person.name} die Kinder schon, zur Vorbereitung (0 bis {VORLAUF_MAX})."
				fehler={vorlaufFehler}
			>
				{#snippet children(a)}
					<input
						{...a}
						type="number"
						inputmode="numeric"
						min="0"
						max={VORLAUF_MAX}
						step="1"
						bind:value={vorlauf}
					/>
				{/snippet}
			</Feld>
			{#if abDatum}
				<p class="satz" role="status">
					{person.name} sieht die Stammblätter dieser Kinder ab {abDatum} bis zum Ende der Aktion.
				</p>
			{/if}
		</div>
	{/if}
</Bestaetigung>

<style>
	.inhalt {
		display: grid;
		gap: var(--abstand-3);
	}
	.ziele {
		margin: 0;
		padding: 0;
		border: none;
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
	}
	legend {
		padding: 0;
		margin-bottom: var(--abstand-2);
		font-weight: 700;
		font-size: var(--text-mittel);
		color: var(--text);
	}
	.ziel {
		position: relative;
		display: grid;
		gap: var(--abstand-1);
		min-height: 56px;
		padding: var(--abstand-2) var(--abstand-4);
		align-content: center;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		color: var(--text);
		cursor: pointer;
	}
	.ziel.gewaehlt {
		border-color: var(--akzent);
		box-shadow: inset 0 0 0 1px var(--akzent);
	}
	.ziel input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	.ziel:has(input:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.ziel-name {
		font-weight: 700;
	}
	.ziel-info {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.satz {
		margin: 0;
		font-size: var(--text-mittel);
	}
	.fehler {
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--warnung);
	}
</style>
