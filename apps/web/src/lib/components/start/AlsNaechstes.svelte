<script lang="ts">
	import { resolve } from '$app/paths';
	import { MediaQuery } from 'svelte/reactivity';
	import AufgabenZeile from '#lib/components/AufgabenZeile.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import KindMarke from '#lib/components/KindMarke.svelte';
	import type { Aufgabe } from '#lib/aufgaben.ts';
	import type { FamilienKind } from '#lib/demo/familie.svelte.ts';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { formatUhrzeit } from '#lib/format.ts';
	import { tagPlus, wochenEnde } from '#lib/minis/dienstwochen.ts';
	import { abstandText, dranTitel, type Dran } from '#lib/minis/dran.ts';

	/*
	 * „Als Nächstes“ der Familien-Startseite in drei wählbaren Formen
	 * (Entwurf 6.12., User: alle drei, professionell überarbeitet). Der
	 * Standard („Karte“) bleibt in der Seite selbst.
	 *
	 * - wochenband: die nächsten 14 Tage als Band (Handy: eine Woche, blätterbar),
	 *   darunter das Nächste groß und „Danach“.
	 * - kalenderblatt: Abreißkalender mit dem Tag des Nächsten, daneben die
	 *   Dienstwoche als kleines Blatt und die Aufgaben als angepinnter Zettel.
	 * - fahrplan: alles Anstehende auf einer Linie, das Dringende zuerst.
	 *
	 * Gleiche Daten wie die Standard-Karte: `termine` sind schon gefiltert und
	 * sortiert (ab jetzt), `stand` ist die Dienstwoche („Du bist dran“) oder
	 * undefined, wenn sie nicht gezeigt wird. Die Kinder je Termin liefert
	 * `kinderVon`. Bewegung nur als Einblenden (Seite), Klickziele stehen still.
	 */
	let {
		form,
		termine,
		kinderVon,
		stand,
		namen = [],
		aufgaben,
		kinder,
		heute,
		leer
	}: {
		form: 'wochenband' | 'kalenderblatt' | 'fahrplan';
		termine: KalenderTermin[];
		kinderVon: (t: KalenderTermin) => FamilienKind[];
		stand?: Dran;
		namen?: string[];
		aufgaben: Aufgabe[];
		kinder: FamilienKind[];
		/** Stichtag (ISO-Tag). */
		heute: string;
		/** Text, wenn nichts ansteht. */
		leer: string;
	} = $props();

	const breit = new MediaQuery('min-width: 720px');

	const datum = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00`);
	const wt = new Intl.DateTimeFormat('de-AT', { weekday: 'short' });
	const wtLang = new Intl.DateTimeFormat('de-AT', { weekday: 'long' });
	const monatKurz = new Intl.DateTimeFormat('de-AT', { month: 'short' });
	const monatLang = new Intl.DateTimeFormat('de-AT', { month: 'long' });
	const kurzTag = (iso: string) => wt.format(datum(iso)).replace('.', '');
	const tagZahl = (iso: string) => Number(iso.slice(8, 10));
	const tageBis = (iso: string) =>
		Math.round((datum(iso).getTime() - datum(heute).getTime()) / 86_400_000);

	/** „heute“, „morgen“, „in 5 Tagen“. */
	function abstand(iso: string): string {
		const n = tageBis(iso);
		if (n <= 0) return 'heute';
		if (n === 1) return 'morgen';
		return `in ${n} Tagen`;
	}
	/** „Fr, 11. Dez.“ */
	const tagKurz = (iso: string) =>
		`${kurzTag(iso)}, ${tagZahl(iso)}. ${monatKurz.format(datum(iso)).replace(/\.?$/, '.')}`;

	const erster = $derived(termine[0]);
	const danach = $derived(termine.slice(1, 3));
	const ersterKinder = $derived(erster ? kinderVon(erster) : []);

	const unterzeile = (t: KalenderTermin) => [t.ort, t.hinweis].filter(Boolean).join(' · ');

	/* Dienstwoche (nur „davor“ und „läuft“ haben einen Zeitraum, der ansteht). */
	const woche = $derived(
		stand && (stand.zustand === 'davor' || stand.zustand === 'laeuft') ? stand.woche : undefined
	);
	const wocheTitel = $derived(stand ? dranTitel(stand, namen) : '');
	const wocheText = $derived.by(() => {
		if (!stand) return '';
		if (stand.zustand === 'davor')
			return `${abstandText(stand.tageBis)}${
				stand.erster
					? ` · erster Gottesdienst ${tagKurz(stand.erster.start)}, ${formatUhrzeit(stand.erster.start)}`
					: ''
			}`;
		if (stand.zustand === 'laeuft')
			return `Nächster Gottesdienst ${tagKurz(stand.naechster.start)}, ${formatUhrzeit(stand.naechster.start)}`;
		if (stand.zustand === 'geschafft') return 'Diese Woche ist geschafft. Danke!';
		return '';
	});
	const inWoche = (iso: string) =>
		!!woche && woche.beginn <= iso.slice(0, 10) && iso.slice(0, 10) <= wochenEnde(woche.beginn);
	const wocheSpanne = $derived(
		woche ? `${tagZahl(woche.beginn)}.–${tagZahl(wochenEnde(woche.beginn))}.` : ''
	);

	/* Aufgaben: höchstens zwei direkt, der Rest über die gewohnte Liste. */
	const direkt = $derived(aufgaben.length > 3 ? aufgaben.slice(0, 2) : aufgaben);
	const mehrAufgaben = $derived(aufgaben.length > 3);

	/* Wochenband: 14 Tage ab heute, am Handy eine Woche auf einmal. */
	let bandSeite = $state(0);
	const tage = $derived(Array.from({ length: 14 }, (_, i) => tagPlus(heute, i)));
	const sichtbar = $derived(breit.current ? tage : tage.slice(bandSeite * 7, bandSeite * 7 + 7));
	const termineAm = (tag: string) => termine.filter((t) => t.start.slice(0, 10) === tag);
	const bandWoche = $derived.by(() => {
		if (!woche) return undefined;
		const von = sichtbar.findIndex((t) => inWoche(t));
		if (von < 0) return undefined;
		let bis = von;
		while (bis + 1 < sichtbar.length && inWoche(sichtbar[bis + 1])) bis++;
		return { von: von + 1, bis: bis + 2 };
	});
	function tagLabel(tag: string): string {
		const was = termineAm(tag).map((t) => t.titel);
		const teile = [
			`${wtLang.format(datum(tag))}, ${tagZahl(tag)}. ${monatLang.format(datum(tag))}`
		];
		if (tag === heute) teile.push('heute');
		if (was.length) teile.push(was.join(', '));
		if (inWoche(tag)) teile.push('Dienstwoche');
		return teile.join(': ');
	}

	/* Fahrplan: Termine der nächsten 14 Tage (höchstens 4) und der Beginn der Dienstwoche. */
	type Halt = { art: 'termin'; tag: string; t: KalenderTermin } | { art: 'woche'; tag: string };
	const halte = $derived.by((): Halt[] => {
		const grenze = tagPlus(heute, 13);
		const liste: Halt[] = termine
			.filter((t) => t.start.slice(0, 10) <= grenze)
			.slice(0, 4)
			.map((t) => ({ art: 'termin', tag: t.start.slice(0, 10), t }));
		if (
			woche &&
			stand?.zustand === 'davor' &&
			woche.beginn <= grenze &&
			!liste.some((h) => h.tag === woche.beginn)
		)
			liste.push({ art: 'woche', tag: woche.beginn });
		return liste.sort((a, b) => a.tag.localeCompare(b.tag));
	});
</script>

{#snippet kinderZeile(ks: FamilienKind[], gruppe?: string)}
	{#if ks.length}
		<span class="kinder">
			<span class="marken">
				{#each ks as kind (kind.id)}<KindMarke {kind} groesse={22} />{/each}
			</span>
			<span>{ks.map((k) => k.vorname).join(' und ')}{gruppe ? ` · ${gruppe}` : ''}</span>
		</span>
	{/if}
{/snippet}

{#snippet aufgabenListe(klasse: string)}
	{#if aufgaben.length}
		<ul class={['aufgaben', klasse]} aria-label="Bitte erledigen">
			{#each direkt as a (a.id)}
				<li>
					<a class={['aufgabe', { dringend: a.dringend }]} href={resolve(a.pfad as '/')}>
						<span class="aufgabe-zeichen" aria-hidden="true">
							<Icon name={a.dringend ? 'circle-alert' : 'list-checks'} groesse={18} />
						</span>
						<span class="aufgabe-text">
							<strong>{a.text}</strong>
							<span>{a.dringend ? 'dringend' : a.unter}</span>
						</span>
						<Icon name="chevron-right" groesse={18} />
					</a>
				</li>
			{/each}
		</ul>
		{#if mehrAufgaben}<AufgabenZeile {aufgaben} {kinder} />{/if}
	{/if}
{/snippet}

{#snippet wocheZeile()}
	{#if stand && stand.zustand !== 'keine'}
		<a class="woche-zeile" href={resolve('/minis')}>
			<span class="woche-zeichen" aria-hidden="true"><Icon name="church" groesse={18} /></span>
			<span class="aufgabe-text">
				<strong>{wocheTitel}</strong>
				<span>{woche ? `${wocheSpanne} · ` : ''}{wocheText}</span>
			</span>
			<Icon name="chevron-right" groesse={18} />
		</a>
	{/if}
{/snippet}

{#snippet naechstesGross(ueber: string)}
	{#if erster}
		<a class="gross" href={resolve('/kalender')}>
			<span class="gross-ueber">{ueber}</span>
			<strong class="gross-titel">{erster.titel}</strong>
			<span class="gross-wann">
				{wtLang.format(datum(erster.start))}, {tagZahl(erster.start)}. {monatLang.format(
					datum(erster.start)
				)} · {formatUhrzeit(erster.start)}
			</span>
			{#if unterzeile(erster)}<span class="gross-ort">{unterzeile(erster)}</span>{/if}
			{@render kinderZeile(ersterKinder, gruppenMarke(erster.gruppe))}
			<span class="gross-link">Im Kalender ansehen <Icon name="chevron-right" groesse="1em" /></span
			>
		</a>
	{:else}
		<div class="gross ruhig">
			<span class="gross-ueber">Als Nächstes</span>
			<strong class="gross-titel">{leer}</strong>
		</div>
	{/if}
{/snippet}

{#if form === 'wochenband'}
	<section class="band theme-karte" aria-labelledby="als-naechstes-titel">
		<h2 class="vorlesen" id="als-naechstes-titel">Als Nächstes</h2>
		<div class="band-kopf">
			<span class="ueberzeile"
				>{breit.current
					? 'Die nächsten zwei Wochen'
					: bandSeite === 0
						? 'Diese Woche'
						: 'Nächste Woche'}</span
			>
			{#if !breit.current}
				<span class="band-blaettern">
					<button
						type="button"
						aria-label="Diese Woche"
						disabled={bandSeite === 0}
						onclick={() => (bandSeite = 0)}><Icon name="chevron-left" groesse={18} /></button
					>
					<button
						type="button"
						aria-label="Nächste Woche"
						disabled={bandSeite === 1}
						onclick={() => (bandSeite = 1)}><Icon name="chevron-right" groesse={18} /></button
					>
				</span>
			{/if}
		</div>
		<ol class="tage" style:--spalten={sichtbar.length}>
			{#each sichtbar as tag (tag)}
				{@const am = termineAm(tag)}
				<li
					class={[
						'tag',
						{
							heute: tag === heute,
							termin: am.some((t) => !t.gottesdienst),
							dienst: inWoche(tag),
							sonntag: datum(tag).getDay() === 0
						}
					]}
					aria-label={tagLabel(tag)}
				>
					<span class="tag-wt" aria-hidden="true">{kurzTag(tag)}</span>
					<span class="tag-zahl" aria-hidden="true">{tagZahl(tag)}</span>
					<span class="tag-punkte" aria-hidden="true">
						{#each am.slice(0, 3) as t (t.id)}<span class={['p', { gd: t.gottesdienst }]}
							></span>{/each}
					</span>
				</li>
			{/each}
			{#if bandWoche}
				<li
					class="band-woche"
					style:grid-column="{bandWoche.von} / {bandWoche.bis}"
					aria-hidden="true"
				>
					<Icon name="church" groesse={14} />
					<span>Dienstwoche{namen.length ? ` ${namen.join(' und ')}` : ''}</span>
				</li>
			{/if}
		</ol>
		<div class="band-unten">
			<div class="haupt-spalte">
				{@render naechstesGross(
					erster ? `Als Nächstes · ${abstand(erster.start)}` : 'Als Nächstes'
				)}
				{@render wocheZeile()}
			</div>
			<div class="danach">
				{#if danach.length}
					<span class="ueberzeile">Danach</span>
					<ul class="danach-liste">
						{#each danach as t (t.id)}
							<li>
								<a class="danach-termin" href={resolve('/kalender')}>
									<span class="mini-datum" aria-hidden="true">
										<b>{tagZahl(t.start)}</b>{kurzTag(t.start)}
									</span>
									<span class="aufgabe-text">
										<strong>{t.titel} · {formatUhrzeit(t.start)}</strong>
										<span
											><span class="vorlesen">{tagKurz(t.start)}: </span>{kinderVon(t)
												.map((k) => k.vorname)
												.join(' und ') || unterzeile(t)}</span
										>
									</span>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
				{@render aufgabenListe('')}
			</div>
		</div>
	</section>
{:else if form === 'kalenderblatt'}
	<div class="blatt-raster">
		<section class="blatt-karte theme-karte" aria-labelledby="als-naechstes-titel">
			{#if erster}
				<div class="abreiss" aria-hidden="true">
					<span class="abreiss-unten zwei"></span>
					<span class="abreiss-unten eins"></span>
					<span class="abreiss-blatt">
						<span class="abreiss-monat">{monatLang.format(datum(erster.start))}</span>
						<span class="abreiss-tag">{tagZahl(erster.start)}</span>
						<span class="abreiss-wt">{wtLang.format(datum(erster.start))}</span>
					</span>
					<span class="ringe"><i></i><i></i><i></i><i></i></span>
				</div>
				<div class="blatt-text">
					<span class="countdown"
						>{tageBis(erster.start) <= 0
							? 'heute'
							: tageBis(erster.start) === 1
								? 'morgen'
								: `noch ${tageBis(erster.start)} Tage`}</span
					>
					<h2 id="als-naechstes-titel" class="blatt-titel">{erster.titel}</h2>
					<span class="blatt-wann"
						>{formatUhrzeit(erster.start)}{unterzeile(erster)
							? ` · ${unterzeile(erster)}`
							: ''}</span
					>
					{@render kinderZeile(ersterKinder, gruppenMarke(erster.gruppe))}
					{#if danach.length}
						<p class="blatt-danach">
							<span>Danach:</span>
							{#each danach as t, i (t.id)}{i ? ' · ' : ' '}{tagKurz(t.start)} {t.titel}{/each}
						</p>
					{/if}
					<a class="text-link" href={resolve('/kalender')}
						>Im Kalender ansehen <Icon name="chevron-right" groesse="1em" /></a
					>
				</div>
			{:else}
				<div class="blatt-text">
					<span class="ueberzeile">Als Nächstes</span>
					<h2 id="als-naechstes-titel" class="blatt-titel">{leer}</h2>
				</div>
			{/if}
		</section>
		<div class="blatt-seite">
			{#if stand && stand.zustand !== 'keine'}
				<a class="dienstblatt" href={resolve('/minis')}>
					<span class="dienst-zettel" aria-hidden="true">
						<span class="dienst-kopf">Dienst</span>
						<span class="dienst-spanne">
							{#if woche}{wocheSpanne}{:else}<Icon name="circle-check" groesse={24} />{/if}
						</span>
					</span>
					<span class="aufgabe-text">
						<span class="ueberzeile">{wocheTitel}</span>
						<strong>{wocheText}</strong>
					</span>
				</a>
			{/if}
			{#if aufgaben.length}
				<div class="zettel">
					<span class="pin" aria-hidden="true"></span>
					<span class="ueberzeile">Bitte erledigen · {aufgaben.length}</span>
					{@render aufgabenListe('auf-zettel')}
				</div>
			{/if}
		</div>
	</div>
{:else}
	<section class="fahrplan theme-karte" aria-labelledby="als-naechstes-titel">
		<h2 class="ueberzeile" id="als-naechstes-titel">Als Nächstes</h2>
		{#if !halte.length && !aufgaben.length}
			<p class="leer">{leer}</p>
		{:else}
			<ol class="linie">
				{#if aufgaben.length}
					<li class="halt halt-aufgabe">
						<span class="wann"><b>heute</b></span>
						<span class="knoten warn" aria-hidden="true"></span>
						<div class="halt-inhalt">{@render aufgabenListe('')}</div>
					</li>
				{/if}
				{#each halte as h, i (h.art === 'termin' ? h.t.id : 'woche')}
					{@const haupt = h.art === 'termin' && h.t === erster}
					<li class={['halt', { haupt }]}>
						<span class="wann">
							<b>{tageBis(h.tag) === 0 ? 'heute' : `${kurzTag(h.tag)} ${tagZahl(h.tag)}.`}</b>
							{#if h.art === 'termin'}<span>{formatUhrzeit(h.t.start)}</span>{/if}
						</span>
						<span
							class={[
								'knoten',
								{ haupt, gd: h.art === 'woche' || (h.art === 'termin' && h.t.gottesdienst) }
							]}
							aria-hidden="true"
						></span>
						<div class="halt-inhalt">
							{#if h.art === 'termin' && haupt}
								<a class="gross" href={resolve('/kalender')}>
									<span class="gross-ueber">{abstand(h.t.start)}</span>
									<strong class="gross-titel">{h.t.titel}</strong>
									{#if unterzeile(h.t)}<span class="gross-ort">{unterzeile(h.t)}</span>{/if}
									{@render kinderZeile(kinderVon(h.t), gruppenMarke(h.t.gruppe))}
								</a>
							{:else if h.art === 'termin'}
								<a class={['halt-zeile', { gd: h.t.gottesdienst }]} href={resolve('/kalender')}>
									<span class="aufgabe-text">
										<strong>{h.t.titel}</strong>
										<span
											>{[
												kinderVon(h.t)
													.map((k) => k.vorname)
													.join(' und '),
												unterzeile(h.t)
											]
												.filter(Boolean)
												.join(' · ')}{woche && h.tag === woche.beginn
												? ' · Dienstwoche beginnt'
												: inWoche(h.tag)
													? ' · Dienstwoche'
													: ''}</span
										>
									</span>
								</a>
							{:else}
								<a class="halt-zeile gd" href={resolve('/minis')}>
									<span class="aufgabe-text">
										<strong>{wocheTitel}</strong>
										<span>{wocheSpanne} · {wocheText}</span>
									</span>
								</a>
							{/if}
						</div>
						{#if i === halte.length - 1}<span class="ende" aria-hidden="true"></span>{/if}
					</li>
				{/each}
			</ol>
			{#if stand?.zustand === 'laeuft' || stand?.zustand === 'geschafft'}
				<div class="fahrplan-woche">{@render wocheZeile()}</div>
			{/if}
		{/if}
		<a class="text-link fahrplan-link" href={resolve('/kalender')}
			>Ganzer Kalender <Icon name="chevron-right" groesse="1em" /></a
		>
	</section>
{/if}

<style>
	/* Gemeinsam ---------------------------------------------------------- */
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.ueberzeile {
		margin: 0;
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--zweit-text);
	}
	.band,
	.blatt-karte,
	.fahrplan {
		border: 1px solid var(--glas-rand);
		border-radius: var(--radius-gross);
		background: var(--glas);
		box-shadow: var(--schatten-schwebend);
	}
	a {
		color: inherit;
		text-decoration: none;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.text-link {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		color: var(--akzent);
		font-weight: 700;
	}
	.text-link:hover {
		text-decoration: underline;
	}
	.kinder {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.marken {
		display: inline-flex;
	}
	.marken > :global(* + *) {
		margin-left: -7px;
	}
	.marken > :global(*) {
		box-shadow: 0 0 0 2px var(--marken-rand, var(--flaeche));
		border-radius: 50%;
	}
	.aufgabe-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 1px;
		overflow-wrap: anywhere;
	}
	.aufgabe-text strong {
		font-size: 15px;
		line-height: 1.3;
	}
	.aufgabe-text > span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}

	/* Großes Nächstes: die eine dunkle Fläche (wie die Standard-Karte). */
	.gross {
		--marken-rand: var(--navigation);
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: linear-gradient(
			160deg,
			var(--navigation),
			color-mix(in srgb, var(--navigation) 70%, var(--akzent))
		);
		color: var(--navigation-text);
		transition: background-color 0.15s;
	}
	.gross.ruhig {
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.gross-ueber {
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--hinweis);
	}
	.ruhig .gross-ueber {
		color: var(--zweit-text);
	}
	.gross-titel {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(24px, 4vw, 32px);
		line-height: 1.1;
		overflow-wrap: anywhere;
	}
	.gross-wann {
		font-weight: 700;
	}
	.gross-wann,
	.gross-ort {
		color: var(--navigation-leise);
		font-size: var(--text-lesen);
	}
	.gross-ort {
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.gross .kinder {
		margin-top: var(--abstand-1);
	}
	.gross-link {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 36px;
		margin-top: auto;
		padding-top: var(--abstand-2);
		font-weight: 700;
	}
	a.gross:hover .gross-link,
	a.gross:hover .gross-titel {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 4px;
	}

	/* Aufgaben- und Wochenzeilen */
	.aufgaben {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.aufgabe,
	.woche-zeile,
	.danach-termin,
	.halt-zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 52px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.aufgabe > :global(svg:last-child),
	.woche-zeile > :global(svg:last-child) {
		flex-shrink: 0;
		color: var(--akzent);
	}
	.aufgabe:hover,
	.woche-zeile:hover,
	.danach-termin:hover,
	.halt-zeile:hover {
		border-color: var(--akzent);
		background: var(--flaeche-zart);
	}
	.aufgabe.dringend {
		border-color: var(--warnung-rand);
		background: var(--warnung-flaeche);
	}
	.aufgabe.dringend:hover {
		border-color: var(--warnung);
	}
	.aufgabe.dringend .aufgabe-text > span {
		color: var(--warnung-dunkel);
		font-weight: 700;
	}
	.aufgabe-zeichen,
	.woche-zeichen {
		width: 34px;
		height: 34px;
		flex-shrink: 0;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.dringend .aufgabe-zeichen {
		background: var(--warnung);
		color: var(--akzent-text);
	}
	.woche-zeichen {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}

	/* A · Wochenband ------------------------------------------------------ */
	.band {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
	}
	.band-kopf {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 32px;
	}
	.band-blaettern {
		display: inline-flex;
		gap: var(--abstand-1);
	}
	.band-blaettern button {
		width: 44px;
		height: 36px;
		display: grid;
		place-items: center;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		cursor: pointer;
	}
	.band-blaettern button:disabled {
		color: var(--farbe-linie);
		cursor: default;
	}
	.tage {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(var(--spalten), minmax(0, 1fr));
		gap: 6px 4px;
	}
	.tag {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1px;
		padding: var(--abstand-2) 0 6px;
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--farbe-grund) 80%, transparent);
		line-height: 1.15;
	}
	.tag-wt {
		font-size: var(--text-etikett);
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--text-leise);
	}
	.tag-zahl {
		font-size: 18px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.tag.sonntag .tag-wt {
		color: var(--warnung);
	}
	.tag.dienst {
		background: color-mix(in srgb, var(--zweit-flaeche) 75%, transparent);
	}
	.tag.heute {
		background: var(--flaeche);
		box-shadow: inset 0 0 0 2px var(--text);
	}
	.tag.termin {
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.tag.termin .tag-wt {
		color: var(--akzent-hell);
	}
	.tag-punkte {
		display: flex;
		gap: 3px;
		height: 6px;
	}
	.p {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--akzent);
	}
	.termin .p {
		background: var(--hinweis);
		color: var(--auf-hinweis);
	}
	.p.gd {
		background: var(--zweit-akzent);
	}
	.band-woche {
		grid-row: 2;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		min-width: 0;
		padding: 4px 10px;
		border-radius: var(--radius-pille);
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.band-woche span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.band-unten {
		display: grid;
		gap: var(--abstand-4);
		align-items: start;
	}
	.haupt-spalte {
		display: grid;
		gap: var(--abstand-2);
	}
	.danach {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.danach-liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.mini-datum {
		width: 40px;
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		font-size: var(--text-etikett);
		font-weight: 700;
		text-transform: uppercase;
		color: var(--text-leise);
		line-height: 1.1;
	}
	.mini-datum b {
		font-size: 19px;
		color: var(--text);
	}

	/* B · Kalenderblatt --------------------------------------------------- */
	.blatt-raster {
		display: grid;
		gap: var(--abstand-4);
	}
	.blatt-karte {
		display: flex;
		align-items: center;
		gap: var(--abstand-5);
		padding: var(--abstand-5);
	}
	.abreiss {
		position: relative;
		flex-shrink: 0;
		width: 112px;
		height: 136px;
	}
	.abreiss-unten,
	.abreiss-blatt {
		position: absolute;
		inset: 10px 0 0;
		border-radius: 10px;
	}
	.abreiss-unten.zwei {
		background: color-mix(in srgb, var(--zweit-flaeche) 85%, var(--farbe-linie));
		rotate: 4deg;
	}
	.abreiss-unten.eins {
		background: var(--zweit-flaeche);
		rotate: -3deg;
	}
	.abreiss-blatt {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background: var(--papier);
		color: var(--papier-text);
		box-shadow: 0 8px 18px rgb(21 40 42 / 0.16);
	}
	.abreiss-monat {
		padding: 14px 0 5px;
		background: var(--akzent);
		color: var(--akzent-text);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.1em;
		text-align: center;
		text-transform: uppercase;
	}
	.abreiss-tag {
		flex: 1;
		display: grid;
		place-items: center;
		font-family: var(--schrift-anzeige);
		font-size: 54px;
		line-height: 1;
		color: var(--papier-text);
	}
	.abreiss-wt {
		padding-bottom: 8px;
		font-size: var(--text-etikett);
		font-weight: 700;
		text-align: center;
		color: var(--text-leise);
	}
	.ringe {
		position: absolute;
		top: 2px;
		left: 0;
		right: 0;
		display: flex;
		justify-content: space-evenly;
	}
	.ringe i {
		width: 7px;
		height: 18px;
		border-radius: 4px;
		background: linear-gradient(90deg, #6d8183, #3c5456);
	}
	.blatt-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.countdown {
		align-self: flex-start;
		padding: 3px 12px;
		border-radius: var(--radius-pille);
		background: var(--hinweis);
		color: var(--auf-hinweis);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.blatt-titel {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: clamp(26px, 4.4vw, 38px);
		line-height: 1.08;
		overflow-wrap: anywhere;
	}
	.blatt-wann {
		color: var(--text-leise);
		font-size: 16px;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.blatt-danach {
		margin: var(--abstand-1) 0 0;
		padding-top: var(--abstand-2);
		border-top: 1px dashed var(--farbe-linie);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.blatt-danach span {
		font-weight: 700;
		color: var(--text);
	}
	.blatt-seite {
		display: grid;
		gap: var(--abstand-4);
		align-content: start;
	}
	.dienstblatt {
		display: flex;
		align-items: center;
		gap: var(--abstand-4);
		padding: var(--abstand-4);
		border: 1px solid var(--glas-rand);
		border-radius: var(--radius-gross);
		background: var(--glas);
		box-shadow: var(--schatten-schwebend);
		transition: border-color 0.15s;
	}
	.dienstblatt:hover {
		border-color: var(--zweit-akzent);
	}
	.dienstblatt .aufgabe-text strong {
		font-size: 15px;
		font-weight: 500;
	}
	.dienst-zettel {
		width: 76px;
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border-radius: 8px;
		background: #fbf6ec;
		box-shadow: 0 4px 10px rgb(21 40 42 / 0.12);
	}
	.dienst-kopf {
		padding: 3px 0;
		background: var(--zweit-akzent);
		color: var(--akzent-text);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.1em;
		text-align: center;
		text-transform: uppercase;
	}
	.dienst-spanne {
		display: grid;
		place-items: center;
		min-height: 48px;
		font-family: var(--schrift-anzeige);
		font-size: var(--text-h2);
		color: var(--farbe-ocker-dunkel);
	}
	.zettel {
		position: relative;
		display: grid;
		gap: var(--abstand-2);
		padding: var(--abstand-5) var(--abstand-4) var(--abstand-4);
		border-radius: 4px 4px var(--radius-gross) 4px;
		background: #fff6d6;
		color: var(--farbe-tinte);
		box-shadow: 0 6px 16px rgb(21 40 42 / 0.12);
		rotate: -0.6deg;
	}
	.zettel .ueberzeile {
		color: #6e4a00;
	}
	.pin {
		position: absolute;
		top: -7px;
		left: 50%;
		width: 16px;
		height: 16px;
		margin-left: -8px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #e8665c, var(--warnung) 60%);
		box-shadow: 0 2px 3px rgb(0 0 0 / 0.28);
	}
	.auf-zettel .aufgabe {
		border-color: rgb(110 74 0 / 0.18);
		background: color-mix(in srgb, var(--papier) 65%, transparent);
	}
	.auf-zettel .aufgabe.dringend {
		border-color: var(--warnung-rand);
		background: var(--warnung-flaeche);
	}

	/* C · Fahrplan -------------------------------------------------------- */
	.fahrplan {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
	}
	.leer {
		margin: 0;
		color: var(--text-leise);
	}
	.linie {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.halt {
		position: relative;
		display: grid;
		grid-template-columns: 58px 22px minmax(0, 1fr);
		gap: 0 var(--abstand-3);
		padding-bottom: var(--abstand-3);
	}
	/* Die Linie läuft hinter den Knoten bis zum nächsten Halt. */
	.halt::before {
		content: '';
		position: absolute;
		left: calc(58px + var(--abstand-3) + 10px);
		top: 14px;
		bottom: -14px;
		width: 2px;
		background: var(--farbe-linie);
	}
	.halt:last-child::before {
		background: repeating-linear-gradient(var(--farbe-linie) 0 4px, transparent 4px 8px);
		bottom: 0;
	}
	.wann {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		padding-top: 12px;
		line-height: 1.15;
		text-align: right;
	}
	.wann b {
		font-size: var(--text-mittel);
	}
	.wann span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.halt-aufgabe .wann b {
		color: var(--warnung);
	}
	.knoten {
		position: relative;
		z-index: 1;
		justify-self: center;
		width: 14px;
		height: 14px;
		margin-top: 16px;
		border-radius: 50%;
		background: var(--akzent);
		box-shadow: 0 0 0 4px var(--akzent-hell);
	}
	.knoten.haupt {
		width: 20px;
		height: 20px;
		margin-top: 18px;
	}
	.knoten.gd {
		background: var(--zweit-akzent);
		box-shadow: 0 0 0 4px var(--zweit-flaeche);
	}
	.knoten.warn {
		background: var(--warnung);
		box-shadow: 0 0 0 4px var(--warnung-flaeche);
	}
	.halt-inhalt {
		min-width: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.halt-zeile.gd {
		border-color: color-mix(in srgb, var(--zweit-akzent) 40%, var(--farbe-linie));
	}
	.fahrplan-woche {
		padding-left: calc(58px + 22px + 2 * var(--abstand-3));
	}
	.fahrplan-link {
		margin-left: calc(58px + 22px + 2 * var(--abstand-3));
	}

	@media (max-width: 599px) {
		.halt {
			grid-template-columns: 44px 18px minmax(0, 1fr);
			gap: 0 var(--abstand-2);
		}
		.halt::before {
			left: calc(44px + var(--abstand-2) + 8px);
		}
		.fahrplan-woche,
		.fahrplan-link {
			padding-left: 0;
			margin-left: 0;
		}
		.blatt-karte {
			gap: var(--abstand-4);
			padding: var(--abstand-4);
			align-items: flex-start;
		}
		.abreiss {
			width: 84px;
			height: 104px;
		}
		.abreiss-tag {
			font-size: 40px;
		}
		.abreiss-monat {
			padding-top: 11px;
			font-size: var(--text-etikett);
		}
	}
	@media (min-width: 720px) {
		.band,
		.fahrplan {
			padding: var(--abstand-5);
		}
	}
	@media (min-width: 960px) {
		.band-unten {
			grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
			gap: var(--abstand-5);
		}
		.blatt-raster {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			gap: var(--abstand-5);
		}
		.abreiss {
			width: 168px;
			height: 200px;
		}
		.abreiss-tag {
			font-size: 84px;
		}
		.abreiss-monat {
			padding-top: 18px;
			font-size: var(--text-klein);
		}
		.abreiss-wt {
			font-size: var(--text-lesen);
		}
		.ringe i {
			width: 9px;
			height: 24px;
		}
	}
</style>
