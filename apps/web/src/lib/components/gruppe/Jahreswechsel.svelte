<script lang="ts">
	import { resolve } from '$app/paths';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import FilterChips from '#lib/components/FilterChips.svelte';
	import { gruppenEmoji } from '#lib/gruppe/symbol.ts';
	import Icon from '#lib/components/Icon.svelte';
	import MarkenKreis from '#lib/components/MarkenKreis.svelte';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import { demoWechselQuelle } from '#lib/demo/wechselQuelle.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import type { WechselGruppe, WechselKind, WechselQuelle } from '#lib/gruppe/wechselQuelle.ts';
	import { gruppenFarbe } from '#lib/gruppenFarben.ts';
	import { tagPlus } from '#lib/leitung.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		istJahreswechselZeit,
		jahreswechselVorschlaege,
		wechselUeberfaellig
	} from '#lib/verwaltung/gruppen.ts';
	import type { Wechselanfrage } from '#lib/verwaltung/modell.ts';
	import { alterAm } from '#lib/verwaltung/stammblatt.ts';
	import {
		giebelhaus,
		kammFlaeche,
		kammLinie,
		hoeheBei,
		tanne,
		type Punkt
	} from '#lib/landschaft/kit.ts';

	/*
	 * Kopf-Szene nach Tageszeit (Landschafts-Runde Paket 3, 5.12.): Hügel in
	 * Petrol mit Lichtkanten, ein Wanderweg hinauf zum Haus der nächsten
	 * Gruppe, Sonne bzw. Mond, Horizontschein, Sterne am Abend und in der
	 * Nacht. Die Tageszeit kommt allein über CSS (`data-tageszeit` am <html>).
	 */
	const H_FERN: Punkt[] = [
		[0, 146],
		[160, 122],
		[340, 138],
		[520, 112],
		[700, 134],
		[880, 108],
		[1060, 126],
		[1200, 112]
	];
	const H_MITTE: Punkt[] = [
		[0, 176],
		[260, 160],
		[520, 172],
		[780, 156],
		[1000, 166],
		[1200, 154]
	];
	const H_VORNE: Punkt[] = [
		[0, 206],
		[300, 194],
		[600, 204],
		[900, 190],
		[1200, 198]
	];
	const SZENE = {
		fern: kammFlaeche(H_FERN, 240),
		fernKante: kammLinie(H_FERN),
		wald: [640, 662, 690, 716, 744, 1088, 1110]
			.map((x, i) => tanne(x, hoeheBei(H_FERN, x) + 3, i % 2 ? 12 : 16).dunkel)
			.join(''),
		mitte: kammFlaeche(H_MITTE, 240),
		mitteKante: kammLinie(H_MITTE),
		vorne: kammFlaeche(H_VORNE, 240),
		vorneKante: kammLinie(H_VORNE),
		tannen: [tanne(930, 164, 26), tanne(948, 166, 18), tanne(1130, 158, 28), tanne(330, 166, 22)],
		haus: giebelhaus(1032, 166, 30, 18),
		weg: 'M140 240C220 216 360 214 470 204S690 180 820 180S980 172 1046 166'
	};
	const STERNE_HELD = Array.from({ length: 46 }, (_, i) => {
		const x = (i * 263 + 41) % 1200;
		const y = 8 + ((i * 71 + (i % 5) * 23) % 150);
		const r = i % 4 === 0 ? 1.4 : 0.9;
		return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
	});
	const STERNE_A = STERNE_HELD.filter((_, i) => i % 2 === 0).join('');
	const STERNE_B = STERNE_HELD.filter((_, i) => i % 2 === 1).join('');

	/*
	 * Jahreswechsel einer Gruppe (Paket 3 Task 4, Redesign Entwurf 5.12.):
	 * Kopfkarte mit Weg von dieser Gruppe in die nächste und „Was noch offen
	 * ist“, darunter je herauswachsendem Kind eine Karte (offen, vorgeschlagen
	 * mit Verlauf, keine passende Gruppe). Rechts: „Daten noch aktuell?“,
	 * wer bleibt (nach Alter) und eingehende Wechsel. Die Karte bleibt nach dem
	 * Vorschlagen stehen, damit „Macht nicht weiter?“ erreichbar bleibt.
	 */
	let {
		gruppe,
		stichtag,
		quelle,
		onteil
	}: {
		gruppe: WechselGruppe;
		stichtag: string;
		/** Ohne Angabe der Testbereich. */
		quelle?: WechselQuelle;
		/** Sprung in einen anderen Reiter (eingehende Wechsel → „Aufnehmen“). */
		onteil?: (teil: 'aufnehmen') => void;
	} = $props();

	// Ohne Recht „Gruppenwechsel“ (Paket 5b Task 6): nur ansehen, kein „Wechsel vorschlagen“.
	const q = $derived(quelle ?? demoWechselQuelle(gruppe.id, stichtag));
	const gesperrt = $derived(q.gesperrt);
	const inZeit = $derived(istJahreswechselZeit(stichtag));
	const jahr = $derived(Number(stichtag.slice(0, 4)));
	const jahrText = $derived(`${jahr}/${String((jahr + 1) % 100).padStart(2, '0')}`);
	const tageBisEnde = $derived(
		Math.round(
			(new Date(`${jahr}-10-31T12:00`).getTime() - new Date(`${stichtag}T12:00`).getTime()) /
				86_400_000
		)
	);

	const gruppeVon = (id: string) => q.gruppen.find((g) => g.id === id);
	const gruppeName = (id: string) => gruppeVon(id)?.name ?? id;
	const zeichenVon = (g: WechselGruppe) =>
		gruppenEmoji(g.symbol) || (Array.from(g.name)[0] ?? '?').toUpperCase();

	type Status = 'offen' | 'ohne' | 'vorgeschlagen';
	type Eintrag = {
		kind: WechselKind;
		alter: number;
		ziel?: WechselGruppe;
		wechsel?: Wechselanfrage;
		status: Status;
	};
	const RANG: Record<Status, number> = { offen: 0, ohne: 1, vorgeschlagen: 2 };

	const eintraege = $derived.by<Eintrag[]>(() =>
		jahreswechselVorschlaege(q.kinder, q.gruppen, gruppe.id, stichtag)
			.map((v) => {
				const wechsel = q.wechsel.find((w) => w.kindId === v.kind.id);
				const status: Status = wechsel ? 'vorgeschlagen' : v.ziel ? 'offen' : 'ohne';
				return { ...v, wechsel, status };
			})
			.sort(
				(a, b) =>
					RANG[a.status] - RANG[b.status] ||
					a.kind.nachname.localeCompare(b.kind.nachname, 'de') ||
					a.kind.vorname.localeCompare(b.kind.vorname, 'de')
			)
	);
	const anzahl = $derived({
		offen: eintraege.filter((e) => e.status !== 'vorgeschlagen').length,
		vorgeschlagen: eintraege.filter((e) => e.status === 'vorgeschlagen').length
	});

	/* Filter und Blättern (Regel „jede Größe passt“). */
	type Filter = 'alle' | 'offen' | 'vorgeschlagen';
	let filter = $state<Filter>('alle');
	const filterZeigen = $derived(anzahl.offen > 0 && anzahl.vorgeschlagen > 0);
	const gefiltert = $derived(
		!filterZeigen || filter === 'alle'
			? eintraege
			: eintraege.filter((e) => (filter === 'offen') === (e.status !== 'vorgeschlagen'))
	);
	const SEITE = 20;
	let seite = $state(0);
	const seiteJetzt = $derived(
		Math.min(seite, Math.max(0, Math.ceil(gefiltert.length / SEITE) - 1))
	);
	const sichtbar = $derived(gefiltert.slice(seiteJetzt * SEITE, (seiteJetzt + 1) * SEITE));

	/* Weg in der Kopfkarte: häufigste Zielgruppe. */
	const hauptZiel = $derived.by(() => {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nur für die Rechnung, kein Zustand
		const zaehler = new Map<string, number>();
		for (const e of eintraege) {
			const id = e.wechsel?.nachGruppe ?? e.ziel?.id;
			if (id) zaehler.set(id, (zaehler.get(id) ?? 0) + 1);
		}
		const best = [...zaehler.entries()].sort((a, b) => b[1] - a[1])[0];
		return best ? gruppeVon(best[0]) : undefined;
	});

	/* „Was noch offen ist“: höchstens vier Kinder, Offenes zuerst. */
	const OFFEN_MAX = 4;
	const offenListe = $derived(eintraege.slice(0, OFFEN_MAX));

	/* Alle aktiven Kinder der Gruppe. */
	const gruppenKinder = $derived(
		q.kinder.filter((k) => k.status === 'aktiv' && k.gruppen.includes(gruppe.id))
	);
	/* „Daten noch aktuell?“ (nur September/Oktober fällig). */
	const datenOffen = $derived(gruppenKinder.filter((k) => q.datenFaellig?.(k.id)));
	const datenBestaetigt = $derived(gruppenKinder.length - datenOffen.length);
	const NAMEN_MAX = 12;
	const RING = 2 * Math.PI * 15;
	const ringAnteil = $derived(
		gruppenKinder.length ? (datenBestaetigt / gruppenKinder.length) * RING : 0
	);

	/* Wer bleibt, nach Alter (nur Kinder mit Geburtsdatum). */
	const herausIds = $derived(new Set(eintraege.map((e) => e.kind.id)));
	const bleiben = $derived(gruppenKinder.filter((k) => !herausIds.has(k.id)));
	const naechstesJahr = $derived(tagPlus(stichtag, 365));
	const alterStufen = $derived.by(() => {
		const stufen: { alter: number; anzahl: number; spaeter: number }[] = [];
		for (let a = gruppe.alterVon; a <= gruppe.alterBis; a++)
			stufen.push({ alter: a, anzahl: 0, spaeter: 0 });
		for (const k of bleiben) {
			if (!k.geburtsdatum) continue;
			const stufe = stufen.find((s) => s.alter === alterAm(k.geburtsdatum!, stichtag));
			if (!stufe) continue;
			stufe.anzahl++;
			if (alterAm(k.geburtsdatum, naechstesJahr) > gruppe.alterBis) stufe.spaeter++;
		}
		return stufen;
	});
	const stufenMax = $derived(Math.max(1, ...alterStufen.map((s) => s.anzahl)));
	const spaeterGesamt = $derived(alterStufen.reduce((s, x) => s + x.spaeter, 0));
	const ohneGeburtsdatum = $derived(bleiben.filter((k) => !k.geburtsdatum).length);
	const stufenText = $derived(
		alterStufen.map((s) => `${s.anzahl} mit ${s.alter}`).join(', ') + ' Jahren'
	);

	/* Wechsel, die zu dieser Gruppe kommen. */
	const kommen = $derived(q.wechsel.filter((w) => w.nachGruppe === gruppe.id).length);

	/* Datum und Text */
	const kurzDatum = new Intl.DateTimeFormat('de-AT', { day: 'numeric', month: 'short' });
	const datumText = (tag: string) => kurzDatum.format(new Date(`${tag}T12:00`));
	const tageSeit = (tag: string) =>
		Math.max(
			0,
			Math.round(
				(new Date(`${stichtag}T12:00`).getTime() - new Date(`${tag}T12:00`).getTime()) / 86_400_000
			)
		);

	function vorschlagen(kindId: string, ziel: WechselGruppe) {
		melden(
			q.gesendet(kindId, ziel.id) ??
				`Wechsel vorgeschlagen. Die Leitung der Gruppe ${ziel.name} nimmt an.`
		);
	}
	let beschaeftigt = $state(false);
	async function zurueckziehen(w: Wechselanfrage, vorname: string) {
		if (beschaeftigt) return;
		beschaeftigt = true;
		const fehler = await q.zurueckziehen(w.id);
		beschaeftigt = false;
		melden(fehler ?? `Vorschlag für ${vorname} zurückgezogen.`);
	}
</script>

{#snippet gruppenMarke(g: WechselGruppe, groesse: number)}
	<span
		class="gruppen-marke"
		style="--gruppenfarbe: {gruppenFarbe(g.id)}; --groesse: {groesse}px"
		aria-hidden="true">{zeichenVon(g)}</span
	>
{/snippet}

<div class="jahreswechsel">
	<section class="held" aria-labelledby="jahreswechsel-titel">
		<div class="schein" aria-hidden="true"></div>
		<svg
			class="sterne"
			viewBox="0 0 1200 200"
			preserveAspectRatio="xMidYMin slice"
			aria-hidden="true"
		>
			<path class="stern-a" d={STERNE_A} />
			<path class="stern-b" d={STERNE_B} />
		</svg>
		<span class="gestirn" aria-hidden="true"></span>
		<svg
			class="szene"
			viewBox="0 100 1200 140"
			preserveAspectRatio="xMidYMax slice"
			aria-hidden="true"
		>
			<path class="huegel-fern" d={SZENE.fern} />
			<path class="kante-fern" d={SZENE.fernKante} />
			<path class="wald" d={SZENE.wald} />
			<path class="huegel-1" d={SZENE.mitte} />
			<path class="kante" d={SZENE.mitteKante} />
			{#each SZENE.tannen as t, i (i)}
				<path class="tanne" d={t.dunkel} />
				<path class="tanne-licht" d={t.hell} />
			{/each}
			<path class="haus-wand" d={SZENE.haus.wand} />
			<path class="haus-licht" d={SZENE.haus.wandLicht} />
			<path class="haus-dach" d={SZENE.haus.dach} />
			<path class="haus-fenster" d={SZENE.haus.fenster} />
			<path class="pfad" d={SZENE.weg} />
			<path class="huegel-2" d={SZENE.vorne} />
			<path class="kante" d={SZENE.vorneKante} />
		</svg>
		<div class="held-text">
			<span class="ueberzeile"
				>Jahreswechsel{#if inZeit}&#32;· bis 31. Oktober{/if}</span
			>
			<div class="titelzeile">
				<h2 id="jahreswechsel-titel">Neues Jungscharjahr {jahrText}</h2>
				<Erklaerung
					titel="Neues Jungscharjahr"
					text="Hier stehen Kinder, die laut Geburtsdatum schon zu alt für die Gruppe {gruppe.name} sind. Schlag ihnen den Wechsel in die passende Gruppe vor, oder melde, wenn sie nicht weitermachen. Der Reiter erscheint im September und Oktober von selbst."
				/>
			</div>
			<p class="einleitung">
				Wer aus der Gruppe {gruppe.name} herauswächst, zieht in die passende Gruppe weiter.
			</p>
			{#if hauptZiel}
				<div class="weg" aria-hidden="true">
					<span class="weg-halt">{@render gruppenMarke(gruppe, 44)}<span>{gruppe.name}</span></span>
					<svg class="weg-bogen" viewBox="0 0 200 40" preserveAspectRatio="none">
						<path d="M4 34 C60 -6 140 -6 196 34" />
					</svg>
					<span class="weg-halt"
						>{@render gruppenMarke(hauptZiel, 44)}<span>{hauptZiel.name}</span></span
					>
				</div>
			{/if}
		</div>

		<div class="stand">
			<div class="stand-kopf">
				<h3>Was noch offen ist</h3>
				{#if inZeit && tageBisEnde >= 0}<span class="leise klein"
						>noch {mehrzahl(tageBisEnde, 'Tag', 'Tage')}</span
					>{/if}
			</div>
			{#if eintraege.length}
				<div
					class="balken"
					role="img"
					aria-label="{anzahl.vorgeschlagen} von {eintraege.length} Kindern geklärt"
				>
					<span style="width: {(anzahl.vorgeschlagen / eintraege.length) * 100}%"></span>
				</div>
				<ul class="offen-liste">
					{#each offenListe as e (e.kind.id)}
						<li>
							{#if e.status === 'vorgeschlagen'}
								<span class="haken erledigt"><Icon name="check" groesse={14} /></span>
								<span class="leise">{e.kind.vorname}: Wechsel vorgeschlagen</span>
							{:else if e.status === 'offen'}
								<span class="haken"></span>
								<span><strong>{e.kind.vorname}</strong>: Wechsel zu {e.ziel?.name} vorschlagen</span
								>
							{:else}
								<span class="haken"></span>
								<span><strong>{e.kind.vorname}</strong>: klären, ob es weitergeht</span>
							{/if}
						</li>
					{/each}
					{#if eintraege.length > OFFEN_MAX}
						<li class="leise klein">und {eintraege.length - OFFEN_MAX} weitere in der Liste</li>
					{/if}
					{#if inZeit && datenOffen.length}
						<li>
							<span class="haken gestrichelt"></span>
							<span class="leise"
								>{mehrzahl(datenOffen.length, 'Familie', 'Familien')}: Daten bestätigen</span
							>
						</li>
					{/if}
				</ul>
			{:else}
				<p class="alles-gut">
					<span class="haken erledigt"><Icon name="check" groesse={14} /></span>
					Gerade wächst niemand aus der Gruppe {gruppe.name} heraus.
				</p>
			{/if}
		</div>
	</section>

	<div class="spalten">
		<section class="kinder" aria-labelledby="heraus-titel">
			<div class="kinder-kopf">
				<h2 id="heraus-titel">Wachsen heraus</h2>
				{#if eintraege.length}<span class="zahl">{eintraege.length}</span>{/if}
				{#if filterZeigen}
					<div class="filter">
						<FilterChips
							bezeichnung="Kinder zeigen"
							titelSichtbar={false}
							optionen={[
								{ id: 'alle', label: `Alle ${eintraege.length}` },
								{ id: 'offen', label: `Offen ${anzahl.offen}` },
								{ id: 'vorgeschlagen', label: `Vorgeschlagen ${anzahl.vorgeschlagen}` }
							]}
							bind:wert={filter}
						/>
					</div>
				{/if}
			</div>

			{#if eintraege.length === 0}
				<p class="leer">
					Niemand ist zu alt für die Gruppe {gruppe.name}.
					{#if ohneGeburtsdatum}
						Bei {mehrzahl(ohneGeburtsdatum, 'Kind', 'Kindern')} fehlt aber das Geburtsdatum.
					{:else}
						Hier gibt es gerade nichts zu tun.
					{/if}
				</p>
			{:else}
				<ul class="karten">
					{#each sichtbar as e, i (e.kind.id)}
						{@const name = `${e.kind.vorname} ${e.kind.nachname}`}
						<li class={['karte', e.status]}>
							<div class="karte-kopf">
								<MarkenKreis
									zeichen={(Array.from(e.kind.vorname)[0] ?? '').toUpperCase()}
									farbe={e.status === 'ohne'
										? 'var(--text-leise)'
										: `var(--farbe-kind-${(i % 3) + 1})`}
									groesse={46}
									aria-hidden="true"
								/>
								<div class="karte-name">
									<strong>{name}</strong>
									<span class="leise klein">{e.alter} Jahre</span>
								</div>
								{#if e.status === 'offen'}
									<span class="status offen-marke"><span class="ring"></span>noch offen</span>
								{:else if e.status === 'vorgeschlagen'}
									<span class="status vorgeschlagen-marke"
										><Icon name="check" groesse={14} />vorgeschlagen</span
									>
								{:else}
									<span class="status ohne-marke"
										><Icon name="circle-alert" groesse={14} />keine Gruppe passt</span
									>
								{/if}
							</div>

							{#if e.status === 'offen' && e.ziel}
								<div class="route">
									<span class="halt"
										>{@render gruppenMarke(gruppe, 34)}<span
											><strong>{gruppe.name}</strong><small
												>{`${gruppe.alterVon}–${gruppe.alterBis} Jahre`}</small
											></span
										></span
									>
									<span class="pfeil" aria-hidden="true"
										><span class="strich"></span><Icon name="arrow-right" groesse={18} /></span
									>
									<span class="halt ziel"
										>{@render gruppenMarke(e.ziel, 34)}<span
											><strong>{e.ziel.name}</strong><small
												>{`${e.ziel.alterVon}–${e.ziel.alterBis} Jahre · passt`}</small
											></span
										></span
									>
								</div>
							{:else if e.status === 'vorgeschlagen' && e.wechsel}
								{@const w = e.wechsel}
								{@const ziel = gruppeName(w.nachGruppe)}
								{@const seit = tageSeit(w.datum)}

								<ol class="verlauf" aria-label="Verlauf für {e.kind.vorname}">
									<li class="fertig">
										<span class="spur"><span class="punkt"></span><span class="linie"></span></span>
										<strong>Vorgeschlagen</strong>
										<span class="leise">{datumText(w.datum)} · {w.vonName}</span>
									</li>
									<li class="jetzt" class:spaet={wechselUeberfaellig(w, stichtag)}>
										<span class="spur"><span class="punkt"></span><span class="linie"></span></span>
										<strong>{ziel} entscheidet</strong>
										<span class="leise"
											>{seit === 0 ? 'seit heute' : `seit ${mehrzahl(seit, 'Tag', 'Tagen')}`}</span
										>
									</li>
									<li>
										<span class="spur"><span class="punkt"></span></span>
										<span class="leise fett">In Gruppe {ziel}</span>
									</li>
								</ol>
							{:else if e.status === 'ohne'}
								<p class="leise klein ohne-text">
									Für {e.alter} Jahre gibt es keine Jungschargruppe. Vielleicht passt etwas anderes in
									der Pfarre.
								</p>
							{/if}

							<div class="karte-fuss">
								{#if e.status === 'offen' && e.ziel}
									<span class="leise klein"
										>{e.kind.vorname} passt zu Gruppe {e.ziel.name}. Die Leitung dort nimmt den
										Wechsel an.</span
									>
								{:else if e.status === 'vorgeschlagen' && e.wechsel}
									<span class="leise klein"
										>Wechsel zu {gruppeName(e.wechsel.nachGruppe)} vorgeschlagen. Die Leitung dort entscheidet.</span
									>
								{:else}
									<span></span>
								{/if}
								<span class="knoepfe">
									{#if q.onkind}
										<button type="button" class="nebenknopf" onclick={() => q.onkind?.(e.kind.id)}
											>Macht nicht weiter?<span class="unsichtbar"> ({name})</span></button
										>
									{:else}
										<a
											href={resolve('/leitung/gruppe/[kind]', { kind: e.kind.id })}
											class="nebenknopf"
										>
											Macht nicht weiter?<span class="unsichtbar"> ({name})</span>
										</a>
									{/if}
									{#if e.status === 'vorgeschlagen' && e.wechsel && !gesperrt}
										{@const w = e.wechsel}
										<button
											type="button"
											class="nebenknopf"
											onclick={() => zurueckziehen(w, e.kind.vorname)}
											>Zurückziehen<span class="unsichtbar"> ({name})</span></button
										>
									{/if}
									{#if e.status === 'offen' && e.ziel && !gesperrt}
										{@const ziel = e.ziel}
										<ErfolgKnopf
											art="senden"
											ansage="Wechsel vorgeschlagen"
											variante="haupt"
											absenden={q.senden && (() => q.senden!(e.kind.id, ziel.id))}
											onaktion={() => vorschlagen(e.kind.id, ziel)}
											>Wechsel vorschlagen<span class="unsichtbar"> für {name}</span></ErfolgKnopf
										>
									{/if}
								</span>
							</div>
						</li>
					{/each}
				</ul>
				{#if gefiltert.length > SEITE}
					<Blaettern
						seite={seiteJetzt}
						proSeite={SEITE}
						gesamt={gefiltert.length}
						was="Kinder, die herauswachsen"
						onseite={(s) => (seite = s)}
					/>
				{/if}
			{/if}
			{#if gesperrt && eintraege.length}<NichtFreigeschaltet />{/if}
		</section>

		<aside class="seite" aria-label="Rund um den Jahreswechsel">
			{#if q.datenFaellig}
				<section class="tafel daten" aria-labelledby="daten-titel">
					<div class="daten-kopf">
						{#if inZeit}
							<svg
								class="ring-grafik"
								viewBox="0 0 36 36"
								role="img"
								aria-label="{datenBestaetigt} von {gruppenKinder.length} Familien haben ihre Daten bestätigt"
							>
								<circle class="ring-grund" cx="18" cy="18" r="15" />
								<circle
									class="ring-wert"
									cx="18"
									cy="18"
									r="15"
									stroke-dasharray="{ringAnteil} {RING}"
									transform="rotate(-90 18 18)"
								/>
								<text x="18" y="17.5" class="ring-zahl"
									>{datenBestaetigt}/{gruppenKinder.length}</text
								>
								<text x="18" y="24" class="ring-wort">Familien</text>
							</svg>
						{/if}
						<div class="daten-text">
							<h2 id="daten-titel">Daten noch aktuell?</h2>
							<p class="leise klein">
								{#if inZeit}
									Die Eltern werden gefragt: „Daten noch aktuell?“
								{:else}
									Im September und Oktober bekommen die Eltern die Bitte „Daten noch aktuell?“.
								{/if}
							</p>
						</div>
					</div>
					{#if inZeit}
						{#if datenOffen.length}
							<div class="namen">
								<h3>Noch nicht bestätigt</h3>
								<ul>
									{#each datenOffen.slice(0, NAMEN_MAX) as k (k.id)}
										<li>{k.vorname} {k.nachname.slice(0, 1)}.</li>
									{/each}
									{#if datenOffen.length > NAMEN_MAX}
										<li class="mehr">und {datenOffen.length - NAMEN_MAX} weitere</li>
									{/if}
								</ul>
							</div>
						{:else if gruppenKinder.length}
							<p class="alles-gut klein">
								<span class="haken erledigt"><Icon name="check" groesse={14} /></span>
								Alle Familien haben bestätigt.
							</p>
						{/if}
					{/if}
				</section>
			{/if}

			<section class="tafel" aria-labelledby="bleiben-titel">
				<div class="tafel-kopf">
					<h2 id="bleiben-titel">Bleiben in der Gruppe</h2>
					<span class="grosse-zahl">{bleiben.length}</span>
				</div>
				{#if bleiben.length - ohneGeburtsdatum > 0}
					<div class="stufen" role="img" aria-label="Alter der Kinder, die bleiben: {stufenText}">
						{#each alterStufen as s (s.alter)}
							<div class="stufe">
								<span class="stufe-zahl">{s.anzahl}</span>
								<span class="saeule" style="height: {(s.anzahl / stufenMax) * 64}px"
									>{#if s.spaeter}<span
											class="spaeter"
											style="height: {(s.spaeter / Math.max(1, s.anzahl)) * 100}%"
										></span>{/if}</span
								>
								<span class="stufe-alter">{s.alter} Jahre</span>
							</div>
						{/each}
					</div>
					{#if spaeterGesamt}
						<p class="legende">
							<span class="muster" aria-hidden="true"></span>
							{mehrzahl(spaeterGesamt, 'Kind wächst', 'Kinder wachsen')} nächstes Jahr heraus
						</p>
					{/if}
				{/if}
				{#if ohneGeburtsdatum}
					<p class="leise klein">
						{mehrzahl(ohneGeburtsdatum, 'Kind', 'Kinder')} ohne Geburtsdatum
					</p>
				{/if}
			</section>

			{#if kommen && onteil}
				<button type="button" class="kommen" onclick={() => onteil('aufnehmen')}>
					<span class="kommen-symbol"><Icon name="arrow-left" groesse={20} /></span>
					<span class="kommen-text"
						><strong>Kommen zu euch</strong><span class="leise klein"
							>{kommen === 1
								? '1 Wechsel wartet auf euch'
								: `${kommen} Wechsel warten auf euch`}</span
						></span
					>
					<span class="kommen-wort">Ansehen</span>
				</button>
			{/if}
		</aside>
	</div>
</div>

<style>
	.jahreswechsel {
		display: grid;
		gap: var(--abstand-5);
		min-width: 0;
	}
	section,
	aside {
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h3);
	}
	h3 {
		margin: 0;
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.leise {
		color: var(--text-leise);
	}
	.klein {
		font-size: var(--text-klein);
	}
	.fett {
		font-weight: 700;
	}

	/* Kopfkarte */
	.held {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		display: grid;
		gap: var(--abstand-5);
		padding: var(--abstand-5);
		border-radius: calc(var(--radius-gross) + 6px);
		background: var(--navigation);
		color: var(--navigation-text);
	}
	@media (min-width: 900px) {
		.held {
			grid-template-columns: minmax(0, 1fr) minmax(300px, 380px);
			align-items: stretch;
			padding: var(--abstand-6, 32px);
		}
	}
	/*
	 * Szene nach Tageszeit. Alles bleibt dunkel genug für die helle Schrift:
	 * Schein und Gestirn liegen rechts bzw. in der Mitte, nie hinter dem Text.
	 */
	.held {
		--held-schein: #f2b07a;
		--held-schein-staerke: 0.22;
		--held-gestirn: #f8e3a6;
		--held-sterne: 0;
		--held-fenster: color-mix(in srgb, var(--navigation) 70%, #fff);
	}
	:global(:root[data-tageszeit='morgen']) .held {
		--held-schein: #f4a68c;
		--held-schein-staerke: 0.3;
		--held-gestirn: #fbd2b0;
	}
	:global(:root[data-tageszeit='nachmittag']) .held {
		--held-schein: #f1cf7e;
		--held-schein-staerke: 0.26;
	}
	:global(:root[data-tageszeit='abend']) .held {
		--held-schein: #ee8f6a;
		--held-schein-staerke: 0.36;
		--held-gestirn: #f6b98a;
		--held-sterne: 0.45;
		--held-fenster: #ffd07a;
	}
	:global(:root[data-tageszeit='nacht']) .held {
		--held-schein: #8fa3d9;
		--held-schein-staerke: 0.2;
		--held-gestirn: #f4f1e4;
		--held-sterne: 1;
		--held-fenster: #ffd98a;
	}
	.schein {
		position: absolute;
		inset: 0;
		z-index: -2;
		opacity: calc(var(--held-schein-staerke) * 2.2);
		background: radial-gradient(ellipse 34% 58% at 66% 66%, var(--held-schein), transparent 72%);
		transition:
			background 2s ease,
			opacity 2s ease;
	}
	.sterne {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		z-index: -2;
		opacity: var(--held-sterne);
		transition: opacity 2s ease;
	}
	.stern-a,
	.stern-b {
		fill: #f3f1e6;
	}
	.gestirn {
		position: absolute;
		z-index: -1;
		top: 30px;
		left: 56%;
		width: 34px;
		height: 34px;
		border-radius: 50%;
		background: var(--held-gestirn);
		box-shadow:
			0 0 0 10px color-mix(in srgb, var(--held-gestirn) 14%, transparent),
			0 0 40px 18px color-mix(in srgb, var(--held-gestirn) 22%, transparent);
		transition:
			background 2s ease,
			box-shadow 2s ease;
	}
	/* Nachts eine Mondsichel: der Schatten deckt die rechte Seite. */
	:global(:root[data-tageszeit='nacht']) .gestirn {
		background: transparent;
		box-shadow:
			inset -9px 3px 0 0 var(--held-gestirn),
			0 0 34px 10px color-mix(in srgb, var(--held-gestirn) 14%, transparent);
	}
	@media (max-width: 899px) {
		.gestirn {
			top: 22px;
			left: auto;
			right: 22px;
			width: 26px;
			height: 26px;
		}
	}
	/* Höhe wächst mit der Breite, damit die Kämme nie oben abgeschnitten werden. */
	.szene {
		position: absolute;
		left: 0;
		bottom: 0;
		width: 100%;
		height: auto;
		aspect-ratio: 1200 / 140;
		min-height: 110px;
		z-index: -1;
	}
	.huegel-fern {
		fill: color-mix(in srgb, var(--navigation) 91%, #fff);
	}
	.wald {
		fill: color-mix(in srgb, var(--navigation) 87%, #fff);
	}
	.huegel-1 {
		fill: color-mix(in srgb, var(--navigation) 84%, #fff);
	}
	.huegel-2 {
		fill: color-mix(in srgb, var(--navigation) 76%, #fff);
	}
	.kante,
	.kante-fern {
		fill: none;
		stroke: color-mix(in srgb, var(--held-schein) 40%, #fff);
		stroke-width: 1.4;
		opacity: 0.35;
		transition: stroke 2s ease;
	}
	.kante-fern {
		opacity: 0.28;
	}
	.tanne {
		fill: color-mix(in srgb, var(--navigation) 80%, #fff);
	}
	.tanne-licht {
		fill: color-mix(in srgb, var(--navigation) 74%, #fff);
	}
	.haus-wand {
		fill: color-mix(in srgb, var(--navigation) 70%, #fff);
	}
	.haus-licht {
		fill: color-mix(in srgb, var(--navigation) 64%, #fff);
	}
	.haus-dach {
		fill: color-mix(in srgb, var(--farbe-ocker-hell) 55%, var(--navigation));
	}
	.haus-fenster {
		fill: var(--held-fenster);
		transition: fill 2s ease;
	}
	.pfad {
		fill: none;
		stroke: var(--farbe-ocker-hell);
		stroke-width: 2;
		stroke-dasharray: 1 7;
		stroke-linecap: round;
		opacity: 0.55;
	}
	@media (prefers-reduced-motion: no-preference) {
		.stern-b {
			animation: held-funkeln 3.8s ease-in-out infinite alternate;
		}
	}
	@keyframes held-funkeln {
		from {
			opacity: 0.3;
		}
		to {
			opacity: 1;
		}
	}
	.held-text {
		display: grid;
		gap: var(--abstand-2);
		align-content: start;
	}
	.ueberzeile {
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--farbe-ocker-hell);
	}
	.titelzeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	/* ⓘ auf Petrol: helle Schrift statt Akzent. */
	.titelzeile :global(.info) {
		color: var(--farbe-ocker-hell);
	}
	:global(:root[data-modus='dunkel']) .titelzeile :global(.info) {
		color: #f1e7d2;
	}
	.held h2 {
		font-size: clamp(28px, 3.4vw, 40px);
		line-height: 1.08;
	}
	.einleitung {
		margin: 0;
		max-width: 46ch;
		color: var(--navigation-leise);
		line-height: 1.5;
	}
	.weg {
		display: flex;
		align-items: flex-end;
		gap: var(--abstand-2);
		margin-top: var(--abstand-4);
		max-width: 420px;
	}
	.weg-halt {
		display: grid;
		justify-items: center;
		gap: 4px;
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.weg-bogen {
		flex: 1;
		height: 44px;
		margin-bottom: 30px;
		overflow: visible;
	}
	.weg-bogen path {
		fill: none;
		stroke: var(--farbe-ocker-hell);
		stroke-width: 2.5;
		stroke-dasharray: 1 9;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
	}
	.gruppen-marke {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: var(--groesse);
		height: var(--groesse);
		border-radius: 50%;
		background: var(--farbe-ocker-hell);
		box-shadow: inset 0 0 0 2px var(--gruppenfarbe);
		color: var(--gruppenfarbe);
		font-weight: 700;
		font-size: calc(var(--groesse) * 0.45);
		line-height: 1;
	}
	.held .gruppen-marke {
		box-shadow:
			inset 0 0 0 2px var(--gruppenfarbe),
			0 0 0 4px rgb(255 255 255 / 0.18);
	}

	/* „Was noch offen ist“ */
	.stand {
		display: grid;
		gap: var(--abstand-3);
		align-content: start;
		padding: var(--abstand-4) var(--abstand-4) var(--abstand-5);
		border-radius: var(--radius-gross);
		background: var(--hintergrund);
		color: var(--text);
		box-shadow: 0 24px 40px -28px rgb(0 0 0 / 0.6);
		align-self: start;
	}
	.stand-kopf {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--abstand-2);
	}
	.stand h3 {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 22px;
		letter-spacing: 0;
		text-transform: none;
		color: var(--text);
	}
	.balken {
		height: 6px;
		border-radius: 3px;
		background: color-mix(in srgb, var(--farbe-ocker-hell) 70%, var(--farbe-linie));
		overflow: hidden;
	}
	.balken span {
		display: block;
		height: 100%;
		border-radius: 3px;
		background: var(--akzent);
	}
	.offen-liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
		font-size: 15px;
	}
	.offen-liste li {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.haken {
		flex: none;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		box-sizing: border-box;
		border: 2px solid var(--farbe-ocker);
	}
	.haken.erledigt {
		border: 0;
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.haken.gestrichelt {
		border-style: dashed;
		border-color: var(--text-leise);
	}
	.alles-gut {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0;
	}

	/* Spalten */
	.spalten {
		display: grid;
		gap: var(--abstand-5);
	}
	@media (min-width: 960px) {
		.spalten {
			grid-template-columns: minmax(0, 1.6fr) minmax(280px, 1fr);
			align-items: start;
		}
	}
	.kinder {
		display: grid;
		gap: var(--abstand-3);
	}
	.kinder-kopf {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--abstand-2) var(--abstand-3);
	}
	.kinder-kopf h2 {
		font-size: var(--text-h2);
	}
	.zahl {
		padding: 1px 10px;
		border-radius: var(--radius-pille);
		/* Etwas dunkler als --farbe-ocker (Pfarrlogo), damit Weiß 4,7:1 erreicht (vorher 3,8:1). */
		background: #8f6e3d;
		color: #fff;
		font-weight: 700;
		font-size: var(--text-klein);
	}
	.filter {
		margin-left: auto;
	}
	.leer {
		margin: 0;
		padding: var(--abstand-4);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.karten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	.karte {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-4) var(--abstand-4) 0;
		border: 1px solid var(--farbe-linie);
		border-radius: calc(var(--radius-gross) + 2px);
		background: var(--flaeche);
		overflow: hidden;
	}
	.karte.ohne {
		border-style: dashed;
		background: color-mix(in srgb, var(--flaeche) 70%, var(--hintergrund));
	}
	.karte-kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.karte-name {
		flex: 1;
		display: grid;
		min-width: 0;
	}
	.karte-name strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 22px;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.status {
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 10px;
		border-radius: 8px;
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.offen-marke {
		background: var(--farbe-ocker-hell);
		color: var(--farbe-ocker-dunkel);
	}
	.ring {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		border: 2px solid currentColor;
		box-sizing: border-box;
	}
	.vorgeschlagen-marke {
		background: var(--akzent-hell);
		color: var(--farbe-petrol-900);
	}
	.ohne-marke {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.route {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: center;
		gap: var(--abstand-2);
		padding: var(--abstand-3);
		border-radius: var(--radius-gross);
		background: var(--hintergrund);
	}
	.halt {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.halt > span:last-child {
		display: grid;
		min-width: 0;
	}
	.halt small {
		font-size: 12px;
		color: var(--text-leise);
	}
	.halt.ziel {
		justify-self: end;
		padding: 5px 12px 5px 5px;
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		box-shadow: inset 0 0 0 1.5px var(--akzent);
	}
	.halt.ziel strong,
	.halt.ziel small {
		color: var(--farbe-petrol-900);
	}
	.pfeil {
		display: flex;
		align-items: center;
		gap: 2px;
		color: var(--farbe-ocker);
	}
	.strich {
		width: clamp(16px, 5vw, 56px);
		height: 2px;
		background: repeating-linear-gradient(90deg, currentColor 0 5px, transparent 5px 10px);
	}
	.verlauf {
		list-style: none;
		margin: 0;
		padding: 0 0 0 calc(46px + var(--abstand-3));
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		font-size: var(--text-klein);
	}
	.verlauf li {
		display: grid;
		gap: 4px;
		align-content: start;
		padding-right: var(--abstand-2);
	}
	.spur {
		display: flex;
		align-items: center;
	}
	.punkt {
		flex: none;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--farbe-linie);
	}
	.linie {
		flex: 1;
		height: 2px;
		background: var(--farbe-linie);
	}
	.verlauf .fertig .punkt,
	.verlauf .fertig .linie {
		background: var(--akzent);
	}
	.verlauf .jetzt .punkt {
		background: var(--flaeche);
		box-shadow: inset 0 0 0 2.5px var(--akzent);
	}
	.verlauf .jetzt.spaet .punkt {
		box-shadow: inset 0 0 0 2.5px var(--farbe-ocker);
	}
	.verlauf .jetzt.spaet .leise {
		color: var(--farbe-ocker-dunkel);
		font-weight: 700;
	}
	.ohne-text {
		margin: 0;
		padding-left: calc(46px + var(--abstand-3));
	}
	.karte-fuss {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2) var(--abstand-3);
		margin: 0 calc(var(--abstand-4) * -1);
		padding: var(--abstand-2) var(--abstand-4);
		border-top: 1px solid var(--farbe-linie);
		background: color-mix(in srgb, var(--flaeche) 60%, var(--hintergrund));
	}
	.karte-fuss > span:first-child {
		flex: 1 1 220px;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		margin-left: auto;
	}
	.nebenknopf {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}
	.nebenknopf:hover {
		border-color: var(--akzent);
		color: var(--akzent);
	}

	/* Seitenspalte */
	.seite {
		display: grid;
		gap: var(--abstand-4);
	}
	.tafel {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: calc(var(--radius-gross) + 2px);
		background: var(--flaeche);
	}
	.tafel-kopf {
		display: flex;
		align-items: baseline;
		gap: var(--abstand-2);
	}
	.tafel-kopf h2 {
		flex: 1;
	}
	.grosse-zahl {
		font-family: var(--schrift-anzeige);
		font-size: 30px;
		line-height: 1;
	}
	.daten-kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-4);
	}
	.daten-text {
		display: grid;
		gap: 4px;
	}
	.daten-text p {
		margin: 0;
		line-height: 1.45;
	}
	.ring-grafik {
		flex: none;
		width: 78px;
		height: 78px;
	}
	.ring-grund,
	.ring-wert {
		fill: none;
		stroke-width: 4.5;
	}
	.ring-grund {
		stroke: var(--farbe-ocker-hell);
	}
	.ring-wert {
		stroke: var(--akzent);
		stroke-linecap: round;
	}
	.ring-zahl {
		text-anchor: middle;
		font-size: 8.5px;
		font-weight: 700;
		fill: var(--text);
	}
	.ring-wort {
		text-anchor: middle;
		font-size: 4px;
		fill: var(--text-leise);
	}
	.namen {
		display: grid;
		gap: var(--abstand-2);
	}
	.namen ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.namen li {
		padding: 4px 10px;
		border-radius: var(--radius-pille);
		background: var(--hintergrund);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.namen li.mehr {
		background: none;
		color: var(--text-leise);
	}
	.stufen {
		display: grid;
		grid-auto-columns: minmax(0, 1fr);
		grid-auto-flow: column;
		gap: var(--abstand-3);
		align-items: end;
		padding-bottom: 4px;
		border-bottom: 1px solid var(--farbe-linie);
	}
	.stufe {
		display: grid;
		justify-items: center;
		gap: 4px;
	}
	.stufe-zahl {
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.saeule {
		position: relative;
		display: block;
		width: 100%;
		min-height: 3px;
		border-radius: 10px 10px 3px 3px;
		background: color-mix(in srgb, var(--akzent) 35%, var(--flaeche));
		overflow: hidden;
	}
	.spaeter,
	.muster {
		background: repeating-linear-gradient(
			135deg,
			var(--akzent) 0 4px,
			color-mix(in srgb, var(--akzent) 75%, #fff) 4px 8px
		);
	}
	.spaeter {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
	}
	.stufe-alter {
		font-size: 12px;
		color: var(--text-leise);
	}
	.legende {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.muster {
		flex: none;
		width: 12px;
		height: 12px;
		border-radius: 3px;
	}
	.kommen {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 44px;
		padding: var(--abstand-4);
		border: 1.5px solid color-mix(in srgb, var(--farbe-ocker) 55%, #fff);
		border-radius: calc(var(--radius-gross) + 2px);
		background: color-mix(in srgb, var(--farbe-ocker-hell) 55%, #fff);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.kommen:hover {
		border-color: var(--farbe-ocker);
	}
	.kommen-symbol {
		flex: none;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 42px;
		height: 42px;
		border-radius: 12px;
		background: var(--farbe-ocker-dunkel);
		color: var(--akzent-text);
	}
	.kommen-text {
		flex: 1;
		display: grid;
	}
	.kommen-wort {
		font-weight: 700;
		color: var(--farbe-ocker-dunkel);
	}

	/* Handy */
	@media (max-width: 600px) {
		.held {
			padding: var(--abstand-4);
		}
		.weg {
			max-width: none;
		}
		.filter {
			margin-left: 0;
			width: 100%;
		}
		.route {
			grid-template-columns: 1fr;
			justify-items: start;
		}
		.route .pfeil {
			transform: rotate(90deg);
			margin-left: 8px;
		}
		.halt.ziel {
			justify-self: start;
		}
		.verlauf {
			padding-left: 0;
		}
		.ohne-text {
			padding-left: 0;
		}
		.karte-kopf {
			flex-wrap: wrap;
		}
		.karte-name {
			flex-basis: calc(100% - 46px - var(--abstand-3));
		}
		.karte-kopf .status {
			order: 3;
			margin-left: calc(46px + var(--abstand-3));
		}
		.knoepfe {
			width: 100%;
		}
		.knoepfe > :global(*) {
			flex: 1 1 auto;
			justify-content: center;
		}
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	/* Dunkel (Runde 7.12.): auf der dunklen Heldenfläche bleibt das helle Ocker. */
	:global(:root[data-modus='dunkel']) .ueberzeile {
		color: #f1e7d2;
	}
	/* Im Dunkeln wird die Fläche dunkel; die feste Rohfarbe wäre dort unlesbar (Kontrast-Scan 11.12.). */
	:global(:root[data-modus='dunkel']) .vorgeschlagen-marke,
	:global(:root[data-modus='dunkel']) .halt.ziel strong,
	:global(:root[data-modus='dunkel']) .halt.ziel small {
		color: var(--text-stark);
	}
</style>
