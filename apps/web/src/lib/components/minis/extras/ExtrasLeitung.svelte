<script lang="ts">
	import Datumsmarke from '#lib/components/Datumsmarke.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import MinisStatus from '#lib/components/minis/MinisStatus.svelte';
	import type { ExtraSicht, ProbeSicht } from '#lib/demo/minisExtras.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { uhrzeit } from '#lib/minis/dran.ts';
	import {
		besetzt,
		bestaetigte,
		bestaetigtText,
		gemeldete,
		PROBE_WORT,
		probenStandText
	} from '#lib/minis/extras.ts';
	import { zeitAm, zeitFarbe } from '#lib/minis/kirchenjahr.ts';
	import { tagKurz } from '#lib/minis/leitung.ts';

	/*
	 * Abschnitt „Extra-Dienste & Proben“ im Reiter „Heute“ der Leitung
	 * (Rework P9f2a, Spez. §3.2): Etikett, eine Karte mit den kommenden
	 * Terminen nach Beginn, darunter „Extra-Dienst eintragen“ und „Probe
	 * ansetzen“ (beide mit Umriss: „Bitte erledigen“ daneben trägt die
	 * Hauptaktionen). Extra-Dienst: „1 von 2 bestätigt“ (rot wie „gesucht“,
	 * grün, wenn voll),
	 * darunter wer bestätigt bzw. gemeldet ist. Probe: „2 kommen · 1 nicht ·
	 * 14 offen“, „Wer kommt?“ klappt die Namen nach Gruppe auf. Je Termin ein
	 * Mehr-Menü mit „Bearbeiten“ und „Absagen“; Abgesagtes trägt die Marke und
	 * im Menü nur „Absage zurücknehmen“ (Gesamt-Review M5).
	 * Kein Bild (Designbild §9.2). Die Rechte prüft die Seite.
	 */
	type Stand = { kommen: string[]; nicht: string[]; offen: string[] };
	let {
		extras,
		proben,
		name,
		stand,
		oneintragen,
		onansetzen,
		onbearbeiten,
		onabsagen,
		onzuruecknehmen
	}: {
		extras: readonly ExtraSicht[];
		proben: readonly ProbeSicht[];
		name: (id: string) => string;
		stand: (terminId: string) => Stand | undefined;
		oneintragen: () => void;
		onansetzen: () => void;
		onbearbeiten: (terminId: string) => void;
		onabsagen: (terminId: string) => void;
		onzuruecknehmen: (terminId: string) => void;
	} = $props();

	const uid = $props.id();

	type Eintrag = { art: 'extra'; sicht: ExtraSicht } | { art: 'probe'; sicht: ProbeSicht };
	const eintraege = $derived(
		[
			...extras.map((sicht): Eintrag => ({ art: 'extra', sicht })),
			...proben.map((sicht): Eintrag => ({ art: 'probe', sicht }))
		].sort((a, b) => a.sicht.termin.start.localeCompare(b.sicht.termin.start))
	);

	let aufgeklappt = $state<string[]>([]);
	function umschalten(id: string) {
		aufgeklappt = aufgeklappt.includes(id)
			? aufgeklappt.filter((x) => x !== id)
			: [...aufgeklappt, id];
	}

	const wann = (t: KalenderTermin) => `${tagKurz(t.start)} · ${uhrzeit(t.start)} · ${t.ort}`;
	const namen = (ids: readonly string[]) => ids.map(name).join(', ');
	const gruppen = (s: Stand) => [
		{ wort: 'Kommen', ids: s.kommen },
		{ wort: 'Nicht', ids: s.nicht },
		{ wort: 'Offen', ids: s.offen }
	];
</script>

<section class="teil" aria-labelledby="{uid}-titel">
	<h2 class="ueberzeile" id="{uid}-titel">Extra-Dienste &amp; Proben</h2>
	<div class="karte">
		{#if eintraege.length === 0}
			<p class="leer">Keine Extra-Dienste oder Proben geplant.</p>
		{:else}
			<ul class="zeilen">
				{#each eintraege as e (e.sicht.termin.id)}
					{@const t = e.sicht.termin}
					{@const tag = t.start.slice(0, 10)}
					{@const auf = aufgeklappt.includes(t.id)}
					<li class="termin">
						<!-- Das Datum steht im Text: die Marke nicht doppelt vorlesen. -->
						<span class="marke" aria-hidden="true"
							><Datumsmarke datum={tag} ton={zeitFarbe[zeitAm(tag)]} /></span
						>
						<div class="worte">
							<h3 class="titel">{t.titel}</h3>
							<p class="text">
								{wann(t)}{#if e.art === 'probe' && !t.titel.includes(PROBE_WORT[e.sicht.art])}<span
										class="art">{PROBE_WORT[e.sicht.art]}</span
									>{/if}
							</p>
							<span class="status">
								{#if e.sicht.abgesagt}
									<MinisStatus ton="abgesagt" text="abgesagt" />
								{:else if e.art === 'extra'}
									{@const x = e.sicht.extra}
									<MinisStatus ton={besetzt(x) ? 'gut' : 'gesucht'} text={bestaetigtText(x)} />
								{:else}
									{@const s = stand(t.id)}
									{#if s}<MinisStatus ton="alle" text={probenStandText(s)} />{/if}
								{/if}
							</span>
							{#if !e.sicht.abgesagt && e.art === 'extra'}
								{@const dabei = bestaetigte(e.sicht.extra)}
								{@const gemeldet = gemeldete(e.sicht.extra)}
								{#if dabei.length}<p class="text">{`Bestätigt: ${namen(dabei)}`}</p>{/if}
								{#if gemeldet.length}<p class="text">{`Gemeldet: ${namen(gemeldet)}`}</p>{/if}
							{:else if !e.sicht.abgesagt}
								{@const s = stand(t.id)}
								{#if s}
									<button
										type="button"
										class="aufklapper"
										aria-expanded={auf}
										aria-label="Wer kommt? {t.titel} am {tagKurz(t.start)}"
										onclick={() => umschalten(t.id)}
										>Wer kommt?<Icon
											name={auf ? 'chevron-up' : 'chevron-down'}
											groesse={16}
										/></button
									>
									{#if auf}
										<div class="gruppen">
											{#each gruppen(s) as g (g.wort)}
												<div class="gruppe" role="group" aria-label={g.wort}>
													<span class="gruppe-wort">{g.wort}</span>
													<span class="gruppe-namen">{g.ids.length ? namen(g.ids) : 'niemand'}</span
													>
												</div>
											{/each}
										</div>
									{/if}
								{/if}
							{/if}
						</div>
						<div class="mehr">
							<MehrMenue
								bezeichnung="{t.titel} am {tagKurz(t.start)}"
								eintraege={e.sicht.abgesagt
									? [{ text: 'Absage zurücknehmen', aktion: () => onzuruecknehmen(t.id) }]
									: [
											{ text: 'Bearbeiten', aktion: () => onbearbeiten(t.id) },
											{ text: 'Absagen', aktion: () => onabsagen(t.id), gefahr: true }
										]}
							/>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
		<div class="aktionen">
			<Knopf onclick={oneintragen}>Extra-Dienst eintragen</Knopf>
			<Knopf onclick={onansetzen}>Probe ansetzen</Knopf>
		</div>
	</div>
</section>

<style>
	/* Wie die übrigen Abschnitte in „Heute“: Etikett, darunter eine Karte (Designbild §3). */
	.teil {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.ueberzeile {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.karte {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		padding: var(--abstand-2);
		min-width: 0;
	}
	.zeilen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
	}
	.termin {
		display: grid;
		grid-template-columns: 48px minmax(0, 1fr) auto;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
		min-width: 0;
	}
	.termin:first-child {
		border-top: none;
	}
	.marke {
		display: inline-flex;
		align-self: start;
	}
	.worte {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		min-width: 0;
	}
	.titel {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: 17px;
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.text {
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	/* Die Art der Probe als leise Zusatzmarke, wie auf /minis. */
	.art {
		display: inline-block;
		margin-left: var(--abstand-2);
		padding: 0 var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hintergrund);
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
	}
	.status {
		display: inline-flex;
		margin: var(--abstand-1) 0 2px;
	}
	.mehr {
		align-self: start;
	}
	/* „Wer kommt?“: leiser Aufklapper, 44 px hoch, Hover nur als Hintergrund. */
	.aufklapper {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		margin-left: calc(-1 * var(--abstand-2));
		padding: 0 var(--abstand-2);
		border: 0;
		border-radius: var(--radius-mittel);
		background: transparent;
		color: var(--akzent-dunkel);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.aufklapper:is(:hover, :focus-visible) {
		background: var(--hintergrund);
	}
	.gruppen {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.gruppe {
		display: grid;
		grid-template-columns: 72px minmax(0, 1fr);
		gap: var(--abstand-2);
		font-size: var(--text-klein);
	}
	.gruppe-wort {
		font-weight: 700;
	}
	.gruppe-namen {
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.leer {
		margin: 0;
		padding: var(--abstand-3) var(--abstand-2);
		color: var(--text-leise);
	}
	.aktionen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-1);
		border-top: 1px solid var(--farbe-linie);
	}
</style>
