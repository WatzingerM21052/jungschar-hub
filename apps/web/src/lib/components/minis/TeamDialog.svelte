<script lang="ts">
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import type { Umkehr } from '#lib/demo/zustand.svelte.ts';
	import { darfPlanFuehren } from '#lib/demo/minisAktionen.svelte.ts';
	import { patronSetzen, teamName } from '#lib/demo/minisPatrone.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import {
		eigenerPatron,
		istEigen,
		patron,
		PATRON_MAX,
		PATRONE,
		patronVorschlag
	} from '#lib/minis/patrone.ts';
	import { formatTag } from '#lib/format.ts';
	import {
		hinweisText,
		minisZahl,
		wochenEnde,
		type WochenHinweis
	} from '#lib/minis/dienstwochen.ts';

	/*
	 * Dialog „Team N“ aus dem Überblick im Reiter „Minis“ (P9f2c, Issue #145):
	 * die Mitglieder (Obermini → Minis → Neulinge, sortiert vom Aufrufer),
	 * Hinweise (zu wenige, kein Obermini) und die nächsten Dienstwochen dieses
	 * Teams in derselben Ausgabe. Wer den Plan führt, verschiebt hier einen
	 * Mini in ein anderes Team (gilt für die noch nicht begonnenen Wochen der
	 * Ausgabe). Ergebnis und Rückgängig stehen im Dialog: Eine Meldung wäre
	 * hinter dem offenen Dialog nicht erreichbar (Fix-Runde W4).
	 */
	let {
		offen = $bindable(false),
		nr,
		farbe,
		mitglieder,
		hinweise = [],
		wochen,
		verschieben = null,
		onverschieben
	}: {
		offen?: boolean;
		nr: number;
		farbe: string;
		mitglieder: readonly { id: string; name: string; obermini: boolean; neu: boolean }[];
		hinweise?: readonly WochenHinweis[];
		/** Beginn (Sonntag) der nächsten Dienstwochen, die erste kann laufen. */
		wochen: readonly { beginn: string; laeuft: boolean }[];
		/** Vorhanden ⇒ Abschnitt „In ein anderes Team“ (nur wer den Plan führt). */
		verschieben?: { andere: readonly number[]; ab: string; bis: string } | null;
		onverschieben?: (kindId: string, ziel: number) => Umkehr | null;
	} = $props();

	const uid = $props.id();
	// Datum nie mitten durch („So.,“ / „22. Nov.“).
	const tag = (iso: string) => formatTag(`${iso}T12:00`).replaceAll(' ', ' ');

	const heiliger = $derived(patron(demo.minisPatrone[nr - 1]));
	const alphabetisch = [...PATRONE].sort((a, b) => a.name.localeCompare(b.name, 'de'));
	const SELBST = 'selbst';
	/** Das Feld für einen eigenen Namen, `null`: zu. */
	let eigener = $state<string | null>(null);
	function patronWaehlen(id: string) {
		if (id === SELBST) return void (eigener = istEigen(heiliger?.id) ? heiliger!.name : '');
		eigener = null;
		patronSetzen(nr, id);
	}
	function eigenenSpeichern(e: SubmitEvent) {
		e.preventDefault();
		// Das Formular steht im Dialog, der selbst eines sein kann.
		e.stopPropagation();
		const id = eigenerPatron(eigener ?? '');
		if (id && patronSetzen(nr, id)) eigener = null;
	}
	function vorschlagen() {
		const id = patronVorschlag(demo.minisPatrone);
		if (id) patronWaehlen(id);
	}

	let wer = $state('');
	let ziel = $state('');
	let ergebnis = $state<{ text: string; umkehr?: Umkehr } | null>(null);
	function ausfuehren() {
		const name = mitglieder.find((m) => m.id === wer)?.name;
		if (!name || !ziel || !onverschieben) return;
		const vorher = mitglieder.map((m) => ({ ...m }));
		const umkehr = onverschieben(wer, Number(ziel));
		// Geschwister wandern mit: alle nennen, die das Team verlassen haben.
		const weg = vorher.filter((m) => !mitglieder.some((x) => x.id === m.id)).map((m) => m.name);
		const namen = weg.includes(name) ? [name, ...weg.filter((n) => n !== name)] : [name];
		const werSatz =
			namen.length > 1
				? `${namen.slice(0, -1).join(', ')} und ${namen.at(-1)} sind`
				: `${name} ist`;
		ergebnis = umkehr
			? { text: `${werSatz} jetzt in Team ${ziel}.`, umkehr }
			: { text: 'Das war nicht möglich.' };
		wer = '';
		ziel = '';
	}
	function zurueck() {
		const grund = ergebnis?.umkehr?.();
		ergebnis = { text: typeof grund === 'string' ? grund : 'Rückgängig gemacht.' };
	}
</script>

<Bestaetigung
	bind:offen
	titel={teamName(nr)}
	groesse="mittel"
	icon="users"
	erklaerung={minisZahl(mitglieder.length)}
	abbrechen={false}
	bestaetigenText="Fertig"
	onbestaetigen={() => {}}
	onschliessen={() => ((ergebnis = null), (eigener = null))}
>
	<div class="inhalt">
		{#if heiliger || darfPlanFuehren()}
			<section aria-labelledby="patron-{uid}">
				<h3 class="titel" id="patron-{uid}">Patron</h3>
				{#if darfPlanFuehren()}
					<div class="patron">
						<Klappwahl
							aria-label="Patron"
							art="feld"
							wert={eigener === null ? (heiliger?.id ?? '') : SELBST}
							optionen={[
								{ wert: '', text: 'Kein Patron' },
								...(istEigen(heiliger?.id) ? [{ wert: heiliger!.id, text: heiliger!.name }] : []),
								{ wert: SELBST, text: 'Eigener Name …' },
								...alphabetisch.map((p) => ({ wert: p.id, text: p.name }))
							]}
							onwahl={patronWaehlen}
						/>
						<Knopf onclick={vorschlagen}><Icon name="shuffle" groesse={18} />Vorschlag</Knopf>
					</div>
					{#if eigener !== null}
						<form class="patron" onsubmit={eigenenSpeichern}>
							<input
								type="text"
								aria-label="Eigener Name"
								placeholder="z. B. Pfarrpatron"
								maxlength={PATRON_MAX}
								bind:value={eigener}
							/>
							<Knopf variante="haupt" type="submit" disabled={!eigenerPatron(eigener)}
								>Übernehmen</Knopf
							>
						</form>
					{/if}
				{/if}
				{#if heiliger?.text && eigener === null}<p class="leise">
						{heiliger.text}, Gedenktag {heiliger.tag}
					</p>{/if}
			</section>
		{/if}
		<section aria-labelledby="mitglieder-{uid}">
			<h3 class="titel" id="mitglieder-{uid}">Mitglieder</h3>
			<ul class="marken">
				{#each mitglieder as m (m.id)}
					<li>
						<Namensmarke vorname={m.name} {farbe} groesse={28} obermini={m.obermini} />
						{#if m.neu}<span class="leise">in Vorbereitung</span>{/if}
					</li>
				{/each}
			</ul>
			{#if hinweise.length}
				<p class="hinweis">
					<Icon name="triangle-alert" groesse="1em" />
					{hinweise.map((h) => hinweisText[h]).join(', ')}
				</p>
			{/if}
		</section>
		<section aria-labelledby="wochen-{uid}">
			<h3 class="titel" id="wochen-{uid}">Nächste Dienstwochen</h3>
			{#if wochen.length}
				<ul class="wochen">
					{#each wochen as w (w.beginn)}
						<li class:jetzt={w.laeuft}>
							<span>{tag(w.beginn)} bis {tag(wochenEnde(w.beginn))}</span>
							{#if w.laeuft}<b>diese Woche</b>{/if}
						</li>
					{/each}
				</ul>
			{:else}
				<p class="leise">Im veröffentlichten Plan ist keine Woche mehr eingeteilt.</p>
			{/if}
		</section>
		{#if verschieben}
			<section aria-labelledby="verschieben-{uid}" class="verschieben">
				<h3 class="titel" id="verschieben-{uid}">In ein anderes Team</h3>
				<p class="leise">
					Geschwister wandern mit, die Familie bekommt eine Meldung. Gilt für die Wochen von
					{tag(verschieben.ab)} bis {tag(verschieben.bis)}
				</p>
				<div class="zeile">
					<div class="feld">
						<span aria-hidden="true">Mini</span>
						<Klappwahl
							aria-label="Mini"
							art="feld"
							wert={wer}
							platzhalter="Bitte wählen"
							optionen={mitglieder.map((m) => ({ wert: m.id, text: m.name }))}
							onwahl={(w) => (wer = w)}
						/>
					</div>
					<div class="feld">
						<span aria-hidden="true">Neues Team</span>
						<Klappwahl
							aria-label="Neues Team"
							art="feld"
							wert={ziel}
							platzhalter="Bitte wählen"
							optionen={verschieben.andere.map((t) => ({ wert: String(t), text: `Team ${t}` }))}
							onwahl={(w) => (ziel = w)}
						/>
					</div>
					<ErfolgKnopf
						art="verschieben"
						ansage="Verschoben"
						disabled={!wer || !ziel}
						onaktion={ausfuehren}
						>{!wer ? 'Erst Mini wählen' : !ziel ? 'Erst Team wählen' : 'Verschieben'}</ErfolgKnopf
					>
				</div>
			</section>
		{/if}
		{#if ergebnis}
			<p class="ergebnis" role="status">
				<span>{ergebnis.text}</span>
				{#if ergebnis.umkehr}<ErfolgKnopf
						dauer={0}
						ansage="Rückgängig gemacht"
						variante="leise"
						onaktion={zurueck}>Rückgängig</ErfolgKnopf
					>{/if}
			</p>
		{/if}
	</div>
</Bestaetigung>

<style>
	.inhalt {
		display: grid;
		gap: var(--abstand-4);
	}
	.titel {
		margin: 0 0 var(--abstand-2);
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	.patron {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		margin-bottom: var(--abstand-2);
	}
	.patron > :global(:first-child) {
		flex: 1 1 180px;
		min-width: 0;
	}
	.patron input {
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	.patron input:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2) var(--abstand-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.marken li {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
	}
	.hinweis {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		margin: var(--abstand-2) 0 0;
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--warnung);
	}
	.wochen {
		display: grid;
		gap: var(--abstand-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.wochen li {
		display: flex;
		justify-content: space-between;
		gap: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-klein);
		background: var(--hintergrund);
	}
	.wochen li.jetzt {
		background: var(--akzent-hell);
	}
	.verschieben {
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: var(--abstand-2) var(--abstand-3);
		margin-top: var(--abstand-2);
	}
	.feld {
		display: grid;
		gap: 4px;
		flex: 1 1 9em;
		font-weight: 700;
		font-size: var(--text-klein);
	}
	.ergebnis {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		margin: 0;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-klein);
		background: var(--erfolg-flaeche);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
</style>
