<!--
	Ein Baustein im Brief-Editor (Block F1): zugeklappt eine Zeile mit Griff,
	Art und Kurzfassung, aufgeklappt die Felder der Art. Text hat eine kleine
	Werkzeugleiste (fett, Zwischentitel, Liste) und Platzhalter zum Einfügen an
	der Schreibmarke. Was aus der Aktion kommt (Packliste, Ablauf), steht hier
	nur als Hinweis mit Link dorthin.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { slide } from 'svelte/transition';
	import Icon from '../Icon.svelte';
	import MehrMenue from '../MehrMenue.svelte';
	import {
		BAUSTEIN_ARTEN,
		ECK_ICONS,
		ECK_NAMEN,
		ECK_REIHENFOLGE,
		type Baustein,
		type EckFeld
	} from '../../elternbriefe/modell';
	import {
		PLATZHALTER,
		fuellenText,
		type BriefKontext,
		type PlatzhalterId,
		type PlatzhalterWerte
	} from '../../elternbriefe/platzhalter';
	import { BRIEF_GRENZEN } from '../../elternbriefe/pruefung';
	import type { Zieher } from '../../ziehen.svelte';

	let {
		baustein,
		index,
		anzahl,
		zieh,
		offen,
		werte,
		kontext,
		fehler,
		ontoggle,
		onentfernen
	}: {
		/** Der Baustein im Zustand; Felder werden direkt geändert. */
		baustein: Baustein;
		index: number;
		anzahl: number;
		zieh: Zieher;
		offen: boolean;
		werte: PlatzhalterWerte;
		kontext: BriefKontext;
		fehler?: string;
		ontoggle: () => void;
		onentfernen: () => void;
	} = $props();

	const info = $derived(BAUSTEIN_ARTEN[baustein.art]);
	const uid = $props.id();
	const mitAktion = $derived(!!kontext.aktion);

	const kurzDatum = new Intl.DateTimeFormat('de-AT', { day: 'numeric', month: 'short' });
	const tag = (d: string) => kurzDatum.format(new Date(`${d}T12:00`));
	const ohneZeichen = (t: string) =>
		fuellenText(t, werte).replace(/\*\*/g, '').replace(/\s+/g, ' ');

	const kurz = $derived.by(() => {
		const b = baustein;
		switch (b.art) {
			case 'text':
			case 'gruss':
				return ohneZeichen(b.text).trim() || 'Noch leer';
			case 'eckdaten':
				return b.felder.map((f) => ECK_NAMEN[f]).join(' · ') || 'Keine Angabe gewählt';
			case 'packliste':
				return `${kontext.lager?.packliste.reduce((n, k) => n + k.posten.length, 0) ?? 0} Dinge aus der Packliste`;
			case 'ablauf':
				return kontext.lager?.tage.some((t) => t.titel)
					? 'Tage aus dem Lagerprogramm'
					: 'Ablauf der Aktion';
			case 'termine':
				return `${tag(b.von)} bis ${tag(b.bis)}`;
			case 'team':
				return kontext.leitung.join(', ') || 'Noch keine Leitung eingetragen';
			case 'rueckmeldung':
				return ohneZeichen(b.frage) || 'Noch kein Satz';
			case 'foto':
				return 'Eine Zustimmung mit Unterschrift, Anmerkung möglich';
		}
	});

	// ---------- Text: Platzhalter und Auszeichnung an der Schreibmarke ----------
	let feld = $state<HTMLTextAreaElement | HTMLInputElement>();
	const passend = $derived(
		PLATZHALTER.filter(
			(p) =>
				(p.quelle !== 'aktion' && p.quelle !== 'lager') ||
				(p.quelle === 'aktion' ? mitAktion : !!kontext.lager)
		)
	);

	/** Ersetzt die Auswahl im Feld und setzt die Schreibmarke dahinter. */
	function einsetzen(neu: (auswahl: string) => string, auswahlBehalten = false) {
		const el = feld;
		if (
			!el ||
			(baustein.art !== 'text' && baustein.art !== 'gruss' && baustein.art !== 'rueckmeldung')
		)
			return;
		const wert = baustein.art === 'rueckmeldung' ? baustein.frage : baustein.text;
		const a = el.selectionStart ?? wert.length;
		const e = el.selectionEnd ?? a;
		const ersatz = neu(wert.slice(a, e));
		const ergebnis = wert.slice(0, a) + ersatz + wert.slice(e);
		if (baustein.art === 'rueckmeldung') baustein.frage = ergebnis;
		else baustein.text = ergebnis;
		requestAnimationFrame(() => {
			el.focus();
			if (auswahlBehalten) el.setSelectionRange(a, a + ersatz.length);
			else el.setSelectionRange(a + ersatz.length, a + ersatz.length);
		});
	}
	const platzhalter = (id: PlatzhalterId) => einsetzen(() => `{${id}}`);
	const fett = () => einsetzen((s) => `**${s || 'fett'}**`, true);

	/** Ganze Zeilen der Auswahl bearbeiten (Zwischentitel, Liste). */
	function zeilen(aendern: (zeile: string) => string) {
		const el = feld;
		if (!el || (baustein.art !== 'text' && baustein.art !== 'gruss')) return;
		const t = baustein.text;
		const a = t.lastIndexOf('\n', (el.selectionStart ?? 0) - 1) + 1;
		let e = t.indexOf('\n', el.selectionEnd ?? a);
		if (e < 0) e = t.length;
		const neu = t.slice(a, e).split('\n').map(aendern).join('\n');
		baustein.text = t.slice(0, a) + neu + t.slice(e);
		requestAnimationFrame(() => {
			el.focus();
			el.setSelectionRange(a, a + neu.length);
		});
	}
	const titel = () =>
		zeilen((z) =>
			/^\*\*.*\*\*$/.test(z) ? z.slice(2, -2) : `**${z.replace(/\*\*/g, '') || 'Zwischentitel'}**`
		);
	const liste = () => zeilen((z) => (z.startsWith('- ') ? z.slice(2) : `- ${z}`));

	function eckUmschalten(f: EckFeld) {
		if (baustein.art !== 'eckdaten') return;
		const an = baustein.felder.includes(f);
		const neu = an ? baustein.felder.filter((x) => x !== f) : [...baustein.felder, f];
		baustein.felder = ECK_REIHENFOLGE.filter((x) => neu.includes(x));
	}

	const menue = $derived([
		...(index > 0
			? [{ text: 'Nach oben', icon: 'arrow-up' as const, aktion: () => zieh.schieben(index, -1) }]
			: []),
		...(index < anzahl - 1
			? [{ text: 'Nach unten', icon: 'arrow-down' as const, aktion: () => zieh.schieben(index, 1) }]
			: []),
		{ text: 'Baustein entfernen', icon: 'trash' as const, gefahr: true, aktion: onentfernen }
	]);
	const zeichen = $derived(
		baustein.art === 'text' || baustein.art === 'gruss' ? baustein.text.length : 0
	);
</script>

{#snippet platzhalterMenue()}
	<MehrMenue
		bezeichnung="Platzhalter einfügen"
		text="Platzhalter"
		icon="plus"
		eintraege={passend.map((p) => ({
			text: werte[p.id] ? p.name : `${p.name} (noch offen)`,
			icon: werte[p.id] ? ('check' as const) : ('triangle-alert' as const),
			aktion: () => platzhalter(p.id)
		}))}
	/>
{/snippet}

<div class={['karte', { offen, fehlerhaft: !!fehler }]}>
	<div class="kopf">
		<button
			type="button"
			class="griff"
			aria-label="{info.name} verschieben, Stelle {index + 1} von {anzahl}"
			aria-describedby="{uid}-griff"
			data-griff-baustein={index}
			onpointerdown={(e) => zieh.runter(e, index)}
			onkeydown={(e) => zieh.taste(e, index)}><Icon name="grip-vertical" groesse={18} /></button
		>
		<span class="unsichtbar" id="{uid}-griff">Mit Pfeil hoch und runter verschieben.</span>
		<button type="button" class="kopf-knopf" aria-expanded={offen} onclick={ontoggle}>
			<span class="art-icon" aria-hidden="true"><Icon name={info.icon} groesse={18} /></span>
			<span class="kopf-text">
				<span class="art-name">{info.name}</span>
				<span class="kurz">{kurz}</span>
			</span>
			{#if fehler}<span class="fehler-punkt" title={fehler}
					><Icon name="circle-alert" groesse={16} /><span class="unsichtbar">{fehler}</span></span
				>{/if}
			<span class="pfeil" aria-hidden="true"><Icon name="chevron-down" groesse={18} /></span>
		</button>
		<MehrMenue bezeichnung={info.name} eintraege={menue} />
	</div>

	{#if offen}
		<div class="inhalt" transition:slide={{ duration: 180 }}>
			{#if fehler}<p class="fehler" role="alert">
					<Icon name="circle-alert" groesse={16} />
					{fehler}
				</p>{/if}

			{#if baustein.art === 'text' || baustein.art === 'gruss'}
				<div class="werkzeug" role="toolbar" aria-label="Text gestalten">
					<button type="button" onclick={fett} title="Markiertes fett"
						><b>F</b><span class="unsichtbar">ett</span></button
					>
					<button type="button" onclick={titel} title="Zeile als Zwischentitel"
						><Icon name="type" groesse={16} /><span class="w-text">Zwischentitel</span></button
					>
					<button type="button" onclick={liste} title="Zeilen als Liste"
						><Icon name="list-checks" groesse={16} /><span class="w-text">Liste</span></button
					>
					{@render platzhalterMenue()}
					<span class="zaehler" class:zuviel={zeichen > BRIEF_GRENZEN.textMax}
						>{zeichen} / {BRIEF_GRENZEN.textMax}</span
					>
				</div>
				<label class="unsichtbar" for="{uid}-text">Text von {info.name}</label>
				<textarea
					id="{uid}-text"
					bind:this={feld}
					bind:value={baustein.text}
					rows="5"
					maxlength={BRIEF_GRENZEN.textMax + 200}></textarea>
				<p class="hilfe">
					Leerzeile = neuer Absatz. „…“ markiert eine Stelle, die ihr noch füllen wollt.
				</p>
			{:else if baustein.art === 'eckdaten'}
				<p class="hilfe oben">Welche Angaben stehen im Kasten?</p>
				<div class="eck-wahl">
					{#each ECK_REIHENFOLGE as f (f)}
						<button
							type="button"
							class="eck-chip"
							aria-pressed={baustein.felder.includes(f)}
							onclick={() => eckUmschalten(f)}
							><Icon name={ECK_ICONS[f]} groesse={16} /> {ECK_NAMEN[f]}</button
						>
					{/each}
				</div>
			{:else if baustein.art === 'termine'}
				<div class="zeitraum">
					<label>
						<span>Von</span>
						<input type="date" bind:value={baustein.von} />
					</label>
					<label>
						<span>Bis</span>
						<input type="date" bind:value={baustein.bis} min={baustein.von} />
					</label>
				</div>
				<p class="hilfe">
					Aktionen und Pfarrtermine der Gruppen aus dem Kalender; die wöchentliche Gruppenstunde
					steht nicht einzeln drin.
				</p>
			{:else if baustein.art === 'rueckmeldung'}
				<label class="feld-titel" for="{uid}-frage">Satz zum Ankreuzen</label>
				<input
					id="{uid}-frage"
					class="eingabe"
					bind:this={feld}
					bind:value={baustein.frage}
					maxlength={BRIEF_GRENZEN.frageMax}
				/>
				<div class="unter-feld">{@render platzhalterMenue()}</div>
				<p class="hilfe">
					Auf Papier ein Abschnitt zum Abtrennen mit Ja/Nein und Unterschrift, in der App ein Knopf
					zur Anmeldung.
				</p>
			{:else if baustein.art === 'packliste' || baustein.art === 'ablauf'}
				<p class="quelle">
					<Icon name="link" groesse={16} />
					<span>
						{baustein.art === 'packliste'
							? 'Kommt aus der Packliste der Lager-Organisation, bei anderen Aktionen aus „Bitte mitnehmen“.'
							: 'Kommt aus dem Lagerprogramm (Tage mit Titel), bei anderen Aktionen aus dem Ablauf.'}
						{#if kontext.aktion?.id}
							<a
								href={resolve(
									baustein.art === 'packliste'
										? '/aktionen/[id]/organisation'
										: '/aktionen/[id]/programm',
									{ id: kontext.aktion.id }
								)}
								>{baustein.art === 'packliste' ? 'Zur Lager-Organisation' : 'Zum Lagerprogramm'}</a
							>
						{/if}
					</span>
				</p>
			{:else if baustein.art === 'team'}
				<p class="quelle">
					<Icon name="users-round" groesse={16} />
					<span>Die Leitung der Empfängergruppen, mit Vornamen.</span>
				</p>
			{:else if baustein.art === 'foto'}
				<p class="quelle">
					<Icon name="camera" groesse={16} />
					<span
						>Auf Papier: eine Zustimmung zum Ankreuzen, Platz für eine Anmerkung und die
						Unterschrift. In der App: ein Link zur Foto-Zustimmung im Hub.</span
					>
				</p>
			{/if}
		</div>
	{/if}
</div>

<style>
	.karte {
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		transition:
			border-color 0.15s,
			box-shadow 0.15s;
	}
	.karte.offen {
		border-color: color-mix(in srgb, var(--akzent) 55%, var(--farbe-linie));
		box-shadow: 0 0 0 1px color-mix(in srgb, var(--akzent) 30%, transparent);
	}
	.karte.fehlerhaft {
		border-color: var(--warnung-rand, var(--warnung));
	}
	.kopf {
		display: flex;
		align-items: center;
		gap: 2px;
		padding: 4px 4px 4px 2px;
	}
	.griff {
		display: grid;
		flex: none;
		place-items: center;
		width: 28px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--radius-klein, 8px);
		background: none;
		color: var(--text-leise);
		cursor: grab;
		touch-action: none;
	}
	.griff:hover,
	.griff:focus-visible {
		color: var(--text);
		background: color-mix(in srgb, var(--text) 6%, transparent);
	}
	.griff:active {
		cursor: grabbing;
	}
	.kopf-knopf {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 10px;
		min-width: 0;
		min-height: 44px;
		padding: 4px 6px;
		border: 0;
		border-radius: var(--radius-klein, 8px);
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.kopf-knopf:hover {
		background: color-mix(in srgb, var(--text) 4%, transparent);
	}
	.kopf-knopf:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: 1px;
	}
	.art-icon {
		display: grid;
		flex: none;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 9px;
		background: var(--akzent-hell);
		color: var(--akzent-dunkel, var(--akzent));
	}
	/* Sehr schmal: Der Name ist wichtiger als sein Bildchen. */
	@media (max-width: 359px) {
		.art-icon {
			display: none;
		}
	}
	.kopf-text {
		display: flex;
		flex-direction: column;
		min-width: 0;
		flex: 1;
	}
	.art-name {
		overflow-wrap: anywhere;
		hyphens: auto;
		font-weight: 700;
		font-size: 0.92rem;
	}
	.kurz {
		overflow: hidden;
		font-size: 0.82rem;
		color: var(--text-leise);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.fehler-punkt {
		display: inline-flex;
		color: var(--warnung);
	}
	.pfeil {
		display: inline-flex;
		color: var(--text-leise);
		transition: transform 0.18s;
	}
	.offen .pfeil {
		transform: rotate(180deg);
	}

	.inhalt {
		padding: 2px 14px 14px 44px;
	}
	.werkzeug {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px;
		margin-bottom: 6px;
	}
	.werkzeug button {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		min-height: 32px;
		padding: 0 9px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein, 8px);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: 0.82rem;
		cursor: pointer;
	}
	.werkzeug button:hover {
		border-color: var(--akzent);
	}
	.werkzeug b {
		font-size: 0.95rem;
	}
	.zaehler {
		margin-left: auto;
		white-space: nowrap;
		font-size: 0.75rem;
		color: var(--text-leise);
		font-variant-numeric: tabular-nums;
	}
	.zaehler.zuviel {
		color: var(--warnung);
		font-weight: 700;
	}
	textarea,
	.eingabe,
	.zeitraum input {
		box-sizing: border-box;
		width: 100%;
		padding: 10px 12px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein, 8px);
		background: var(--hintergrund, var(--flaeche));
		color: var(--text);
		font: inherit;
		font-size: 0.95rem;
		line-height: 1.5;
	}
	textarea {
		min-height: 7.5em;
		resize: vertical;
		field-sizing: content;
		max-height: 60vh;
	}
	textarea:focus,
	.eingabe:focus,
	.zeitraum input:focus {
		border-color: var(--akzent);
		outline: 2px solid color-mix(in srgb, var(--akzent) 30%, transparent);
	}
	.unter-feld {
		margin-top: 8px;
	}
	.hilfe {
		margin: 8px 0 0;
		font-size: 0.78rem;
		color: var(--text-leise);
	}
	.hilfe.oben {
		margin: 0 0 8px;
	}
	.feld-titel {
		display: block;
		margin-bottom: 6px;
		font-size: 0.82rem;
		font-weight: 700;
	}
	.eck-wahl {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.eck-chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 34px;
		padding: 0 11px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: 0.82rem;
		font-weight: 700;
		cursor: pointer;
	}
	.eck-chip:hover {
		border-color: var(--akzent);
	}
	.eck-chip[aria-pressed='true'] {
		border-color: var(--akzent);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.zeitraum {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}
	.zeitraum label span {
		display: block;
		margin-bottom: 4px;
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--text-leise);
	}
	.quelle {
		display: flex;
		gap: 8px;
		margin: 0;
		padding: 10px 12px;
		border-radius: var(--radius-klein, 8px);
		background: var(--flaeche-zart);
		font-size: 0.86rem;
		color: var(--text-leise);
	}
	.quelle :global(svg) {
		flex: none;
		margin-top: 2px;
		color: var(--akzent);
	}
	.quelle a {
		display: inline-block;
		margin-left: 4px;
		color: var(--akzent);
		font-weight: 700;
	}
	.fehler {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 0 0 8px;
		color: var(--warnung);
		font-size: 0.85rem;
		font-weight: 700;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (max-width: 560px) {
		.inhalt {
			padding-left: 14px;
		}
		.w-text {
			display: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.karte,
		.pfeil {
			transition: none;
		}
	}
</style>
