<script lang="ts">
	import { tick, untrack } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { jetztLokal } from '#lib/demo/minisAktionen.svelte.ts';
	import type { ExtraEingabe, ExtraSicht } from '#lib/demo/minisExtras.svelte.ts';
	import {
		bestaetigte,
		EXTRA_ARTEN,
		EXTRA_GESUCHT_MAX,
		EXTRA_LOESCH_TAGE,
		EXTRA_NOTIZ_MAX,
		type ExtraArt
	} from '#lib/minis/extras.ts';
	import { vorschlagGrund, type Vorschlag } from '#lib/minis/gerechtigkeit.ts';
	import { PAPIER_TYPEN, papierDateiFehler, typAusDatei } from '#lib/verwaltung/papier.ts';

	/*
	 * Extra-Dienst eintragen oder bearbeiten (Rework P9f2a, Spez. §3.3).
	 * Aufbau wie „Termin bearbeiten“: `Feld` mit Fehlertext, beim Speichern
	 * der Fokus auf das erste fehlerhafte Feld. Die Prüfung entspricht
	 * `extraEintragen`/`extraAendern`; `onspeichern` läuft in `pruefen`, damit
	 * der Dialog offen bleibt, wenn die Aktion ablehnt. Mit `vorlage` ist
	 * alles vorbelegt; „Gleich bestätigen“ gibt es nur beim Eintragen. Der
	 * Dialog wird je Öffnen neu angelegt (`{#key}` beim Aufrufer).
	 */
	let {
		offen = $bindable(false),
		vorlage,
		vorschlaege,
		name,
		onspeichern
	}: {
		offen?: boolean;
		vorlage?: ExtraSicht;
		vorschlaege: readonly Vorschlag[];
		name: (id: string) => string;
		onspeichern: (e: ExtraEingabe) => boolean;
	} = $props();

	const uid = $props.id();
	const TRENNER = ' · ';
	const v = untrack(() => vorlage);
	const anhangVorher = v?.extra.anhang?.name;
	const schonBestaetigt = v ? bestaetigte(v.extra).length : 0;

	let art = $state<ExtraArt>(v?.extra.art ?? 'hochzeit');
	let titel = $state(v?.extra.art === 'sonstiges' ? v.termin.titel : '');
	let datum = $state(v?.termin.start.slice(0, 10) ?? '');
	let uhrzeit = $state(v?.termin.start.slice(11, 16) ?? '');
	let ort = $state(v?.termin.ort ?? 'Pfarrkirche');
	let gesucht = $state<number | null>(v?.extra.gesucht ?? 2);
	let notiz = $state(v?.extra.notiz ?? '');
	let behalten = $state(!!anhangVorher);
	let datei = $state<File | undefined>();
	let gleich = $state<string[]>([]);
	let gesendet = $state(false);
	let abgelehnt = $state(false);
	let dateiFeld = $state<HTMLInputElement>();

	const heute = jetztLokal().slice(0, 10);

	type Fehler = Partial<
		Record<'titel' | 'datum' | 'uhrzeit' | 'ort' | 'gesucht' | 'datei', string>
	>;
	function pruefe(): Fehler {
		const f: Fehler = {};
		if (art === 'sonstiges' && !titel.trim()) f.titel = 'Bitte einen Titel angeben.';
		if (!datum) f.datum = 'Bitte ein Datum wählen.';
		else if (datum < heute) f.datum = 'Das Datum liegt in der Vergangenheit.';
		if (!uhrzeit) f.uhrzeit = 'Bitte eine Uhrzeit wählen.';
		else if (datum && !f.datum && `${datum}T${uhrzeit}` <= jetztLokal())
			f.uhrzeit = 'Die Uhrzeit liegt in der Vergangenheit.';
		if (!ort.trim()) f.ort = 'Bitte einen Ort angeben.';
		const n = gesucht ?? 0;
		if (!Number.isInteger(n) || n < 1 || n > EXTRA_GESUCHT_MAX)
			f.gesucht = `Bitte 1 bis ${EXTRA_GESUCHT_MAX} Minis.`;
		else if (n < schonBestaetigt) f.gesucht = `Es sind schon ${schonBestaetigt} Minis bestätigt.`;
		const dateiFehler = datei
			? papierDateiFehler({ name: datei.name, typ: typAusDatei(datei), groesse: datei.size })
			: undefined;
		if (dateiFehler) f.datei = dateiFehler;
		return f;
	}
	// Den Dateifehler gleich nach der Wahl zeigen, die übrigen erst nach „Speichern“.
	const fehler = $derived.by(() => {
		const f = pruefe();
		return gesendet ? f : { datei: f.datei };
	});

	function dateiGewaehlt(e: Event) {
		const f = (e.currentTarget as HTMLInputElement).files?.[0];
		datei = f;
		if (f) behalten = false;
	}
	function entfernen() {
		behalten = false;
		datei = undefined;
		if (dateiFeld) dateiFeld.value = '';
	}

	// Höchstens so viele gleich bestätigen, wie gesucht sind.
	const voll = $derived(gleich.length >= (gesucht ?? 0));

	function eingabe(): ExtraEingabe {
		const n = gesucht ?? 0;
		const e: ExtraEingabe = {
			art,
			start: `${datum}T${uhrzeit}`,
			ort: ort.trim(),
			gesucht: n
		};
		if (art === 'sonstiges') e.titel = titel.trim();
		const text = notiz.trim();
		if (text) e.notiz = text;
		// Ohne Typ vom Browser (HEIC) aus der Endung, wie bei Papier-Erklärungen.
		if (datei) e.anhang = { datei: new File([datei], datei.name, { type: typAusDatei(datei) }) };
		else if (behalten) e.anhang = { behalten: true };
		if (!v) e.gleichBestaetigt = gleich.slice(0, n);
		return e;
	}

	function pruefen(): boolean {
		gesendet = true;
		abgelehnt = false;
		if (Object.keys(pruefe()).length) {
			tick().then(() =>
				document.querySelector<HTMLElement>(`#extra-${uid} [aria-invalid="true"]`)?.focus()
			);
			return false;
		}
		if (onspeichern(eingabe())) return true;
		abgelehnt = true;
		return false;
	}
</script>

<Bestaetigung
	bind:offen
	titel={v ? 'Extra-Dienst bearbeiten' : 'Extra-Dienst eintragen'}
	bestaetigenText="Speichern"
	{pruefen}
	onbestaetigen={() => {}}
>
	<div class="felder" id="extra-{uid}">
		<fieldset class="wahl-liste">
			<legend class="legende">Art</legend>
			<div class="arten">
				{#each EXTRA_ARTEN as a (a.id)}
					<label class="art">
						<input type="radio" name="art-{uid}" value={a.id} bind:group={art} />
						<span>{a.wort}</span>
					</label>
				{/each}
			</div>
		</fieldset>
		{#if art === 'sonstiges'}
			<Feld id="titel-{uid}" label="Titel" pflicht fehler={fehler.titel}>
				{#snippet children(a)}
					<input {...a} type="text" maxlength="60" autocomplete="off" bind:value={titel} />
				{/snippet}
			</Feld>
		{/if}
		<div class="reihe">
			<Feld id="datum-{uid}" label="Datum" pflicht fehler={fehler.datum}>
				{#snippet children(a)}
					<input {...a} type="date" min={heute} bind:value={datum} />
				{/snippet}
			</Feld>
			<Feld id="uhrzeit-{uid}" label="Uhrzeit" pflicht fehler={fehler.uhrzeit}>
				{#snippet children(a)}
					<input {...a} type="time" bind:value={uhrzeit} />
				{/snippet}
			</Feld>
		</div>
		<div class="reihe">
			<Feld id="ort-{uid}" label="Ort" pflicht fehler={fehler.ort}>
				{#snippet children(a)}
					<input {...a} type="text" maxlength="60" bind:value={ort} />
				{/snippet}
			</Feld>
			<Feld id="gesucht-{uid}" label="Wie viele Minis?" pflicht fehler={fehler.gesucht}>
				{#snippet children(a)}
					<input
						{...a}
						type="number"
						inputmode="numeric"
						min="1"
						max={EXTRA_GESUCHT_MAX}
						bind:value={gesucht}
					/>
				{/snippet}
			</Feld>
		</div>
		<Feld
			id="notiz-{uid}"
			label="Notiz"
			hilfe="Wird {EXTRA_LOESCH_TAGE} Tage nach dem Dienst gelöscht."
		>
			{#snippet children(a)}
				<textarea {...a} rows="2" maxlength={EXTRA_NOTIZ_MAX} bind:value={notiz}></textarea>
				<span class="zaehler" aria-live="polite">{notiz.length}/{EXTRA_NOTIZ_MAX}</span>
			{/snippet}
		</Feld>
		{#if behalten && anhangVorher}
			<div class="behalten">
				<Icon name="file-text" groesse={18} />
				<span class="behalten-name">{anhangVorher} behalten</span>
				<Knopf variante="leise" onclick={entfernen}>Entfernen</Knopf>
			</div>
		{/if}
		<Feld
			id="anhang-{uid}"
			label="Parte oder Anhang"
			hilfe="PDF oder Bild, höchstens 10 MB."
			fehler={fehler.datei}
		>
			{#snippet children(a)}
				<input
					{...a}
					bind:this={dateiFeld}
					type="file"
					accept={[...PAPIER_TYPEN, '.heic'].join(',')}
					onchange={dateiGewaehlt}
				/>
			{/snippet}
		</Feld>
		{#if !v && vorschlaege.length}
			<fieldset class="wahl-liste">
				<legend class="legende">Gleich bestätigen</legend>
				{#each vorschlaege as x (x.miniId)}
					{@const an = gleich.includes(x.miniId)}
					<label class="wahl" class:aus={!an && voll}>
						<input type="checkbox" value={x.miniId} disabled={!an && voll} bind:group={gleich} />
						<span>{name(x.miniId)}<span class="grund">{TRENNER}{vorschlagGrund(x)}</span></span>
					</label>
				{/each}
			</fieldset>
		{/if}
		{#if abgelehnt}
			<p class="fehler-zusammen" role="alert">Das war nicht möglich.</p>
		{:else if gesendet && Object.values(fehler).some(Boolean)}
			<p class="fehler-zusammen" role="alert">Bitte prüfe die markierten Felder.</p>
		{/if}
	</div>
</Bestaetigung>

<style>
	.felder {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		color: var(--text);
	}
	.reihe {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
		gap: var(--abstand-3);
	}
	.wahl-liste {
		border: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.legende {
		padding: 0;
		margin-bottom: var(--abstand-1);
		font-weight: 700;
		font-size: 14px;
	}
	/* Die fünf Arten als Kacheln mit Rahmen, 44 px hoch, umbrechend. */
	.arten {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.art {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		cursor: pointer;
		transition: border-color 0.15s;
	}
	.art:hover {
		border-color: var(--akzent);
	}
	.art:has(input:checked) {
		border-color: var(--akzent);
		background: var(--akzent-hell);
		font-weight: 700;
	}
	.art input,
	.wahl input {
		width: 20px;
		height: 20px;
		margin: 0;
		flex: none;
		accent-color: var(--akzent);
	}
	.zaehler {
		align-self: flex-end;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.behalten {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		color: var(--text);
	}
	.behalten-name {
		flex: 1 1 auto;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.wahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		cursor: pointer;
	}
	.wahl.aus {
		color: var(--text-leise);
		cursor: default;
	}
	.grund {
		font-size: 14px;
		color: var(--text-leise);
	}
	.fehler-zusammen {
		margin: 0;
		font-weight: 700;
		color: var(--warnung);
	}
</style>
