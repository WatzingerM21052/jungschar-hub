<script lang="ts">
	import { druck } from '#lib/drucken.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Abschnitt from '#lib/components/stammblatt/Abschnitt.svelte';
	import AusweisKarte from '#lib/components/stammblatt/AusweisKarte.svelte';
	import { allergenName } from '#lib/allergene.ts';
	import { gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import { anmerkungLoeschen, anmerkungSetzen } from '#lib/demo/infoElternAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit } from '#lib/format.ts';
	import { abTag } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { ANMERKUNG_MAX, anmerkungFehler } from '#lib/verwaltung/infoEltern.ts';
	import type { InfoKopplung, Kind } from '#lib/verwaltung/modell.ts';
	import { alterAm, datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Nur lesende Sicht gekoppelter Eltern auf ein volljähriges Mitglied
	 * (Paket 5d). Termine und Aktionen immer, Abenteuer-Pass und Notfallkarte
	 * nur, wenn das Mitglied sie freigegeben hat, dazu die eigene Anmerkung,
	 * falls erlaubt. Bewusst ohne die Bausteine der Familie (`TerminZeile`,
	 * `kinderFuer`): Die richten sich nach den eigenen Kindern des Kontos und
	 * verlinken auf Aktionen mit Anmeldung. Nichts hier gibt Eltern-Rechte.
	 */
	let { kind, kopplung, stichtag }: { kind: Kind; kopplung: InfoKopplung; stichtag: string } =
		$props();

	const amPc = new MediaQuery('min-width: 960px');
	const uid = $props.id();

	const alter = $derived(kind.geburtsdatum ? alterAm(kind.geburtsdatum, stichtag) : undefined);
	const ersteGruppe = $derived(
		demo.gruppen.find((g) => kind.gruppen.includes(g.id))?.name ??
			(kind.gruppen.length ? gruppenName(kind.gruppen[0]) : 'ohne Gruppe')
	);

	// Kommende Termine der Gruppen des Mitglieds und Aktionen, für die es
	// angemeldet ist (`fuer`). Ohne Links, damit keine Anmeldung angeboten wird.
	const termine = $derived(
		abTag(
			demo.termine.filter((t) =>
				t.fuer ? t.fuer.includes(kind.id) : kind.gruppen.includes(t.gruppe)
			),
			stichtag
		).sort((a, b) => a.start.localeCompare(b.start))
	);

	// Notfallkarte nur mit Freigabe und einer bestehenden, nicht widerrufenen
	// Einwilligung. Die Nachlaufzeit nach einem Widerruf gilt nur für die Leitung.
	const notfallZeigen = $derived(
		kopplung.sicht.notfallkarte &&
			!!kind.einwilligung.gesundheit &&
			!kind.einwilligung.gesundheit.widerrufenAm
	);

	// Anmerkung der Eltern (höchstens 200 Zeichen).
	let text = $state('');
	let versucht = $state(false);
	$effect.pre(() => {
		const vorhanden = kopplung.anmerkung?.text ?? '';
		untrack(() => {
			text = vorhanden;
			versucht = false;
		});
	});
	const fehler = $derived(versucht ? anmerkungFehler(text) : undefined);
	let loeschenOffen = $state(false);

	function speichern() {
		versucht = true;
		if (anmerkungFehler(text)) {
			document.getElementById(`anmerkung-${uid}`)?.focus();
			return;
		}
		melden(
			anmerkungSetzen(kind.id, text, stichtag) ? 'Anmerkung gespeichert.' : 'Das war nicht möglich.'
		);
	}
</script>

<a class="zurueck" href={resolve('/mehr/kinder')}
	><Icon name="arrow-left" groesse="1em" /> Alle Kinder</a
>
<SeitenKopf ueber="Ihr werdet informiert" titel={kind.vorname} />

<div class="blatt" class:pc={amPc.current}>
	<InfoBox>{kind.vorname} hält euch freiwillig informiert. Ändern könnt ihr hier nichts.</InfoBox>

	<Abschnitt
		id="termine"
		icon="calendar-days"
		titel="Termine und Aktionen"
		zusammenfassung="{termine.length} {termine.length === 1 ? 'Termin' : 'Termine'}"
		fest={amPc.current || druck.an}
		offen
	>
		{#if termine.length}
			<ul class="termine" aria-label="Kommende Termine von {kind.vorname}">
				{#each termine as t (t.id)}
					<li class:abgesagt={demo.abgesagt.includes(t.id)}>
						<span class="wann">
							{formatTag(t.start)}, {formatUhrzeit(t.start)}{#if t.ende}–{formatUhrzeit(
									t.ende
								)}{/if}
						</span>
						<strong>{t.titel}</strong>
						<span class="ort">{[t.ort, t.hinweis].filter(Boolean).join(' · ')}</span>
						{#if demo.abgesagt.includes(t.id)}<span class="abgesagt-hinweis">Abgesagt</span>{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<p class="leise">Gerade stehen keine Termine an.</p>
		{/if}
	</Abschnitt>

	{#if kopplung.sicht.pass}
		<Abschnitt
			id="pass"
			icon="star"
			titel="Abenteuer-Pass"
			ton="pass"
			zusammenfassung="{demo.abzeichen[kind.id]?.length ?? 0} Abzeichen"
			fest={amPc.current || druck.an}
		>
			<AusweisKarte {kind} gruppe={ersteGruppe} {alter} entfernbar={false} />
		</Abschnitt>
	{/if}

	{#if notfallZeigen}
		<Abschnitt
			id="notfall"
			icon="heart-pulse"
			titel="Notfallkarte"
			ton="notfall"
			zusammenfassung="nur ansehen"
			fest={amPc.current || druck.an}
		>
			<dl class="zeilen">
				{#each kind.notfall.kontakte as k, i (i)}
					<div>
						<dt>Kontakt {i + 1}</dt>
						<dd>
							<span>{k.name}{k.beziehung ? ` (${k.beziehung})` : ''}</span>
							<span class="nummer">{k.telefon}</span>
						</dd>
					</div>
				{/each}
				<div>
					<dt>Allergien</dt>
					<dd>
						{kind.notfall.allergene.length
							? kind.notfall.allergene.map((a) => allergenName(a)).join(', ')
							: 'keine angegeben'}
					</dd>
				</div>
				<div>
					<dt>Medikamente</dt>
					<dd>{kind.notfall.medikamente || '—'}</dd>
				</div>
				<div>
					<dt>Ernährung</dt>
					<dd>{kind.notfall.ernaehrung || '—'}</dd>
				</div>
			</dl>
		</Abschnitt>
	{/if}

	{#if kopplung.anmerkenErlaubt}
		<Abschnitt
			id="anmerkung"
			icon="message-square"
			titel="Eure Anmerkung"
			zusammenfassung={kopplung.anmerkung ? 'eine Anmerkung' : '—'}
			fest={amPc.current || druck.an}
		>
			<form
				class="anmerkung"
				onsubmit={(e) => {
					e.preventDefault();
					speichern();
				}}
			>
				<p class="leise">
					Eine kurze Notiz für {kind.vorname} und die Leitung, gekennzeichnet als „von {demo.konten.find(
						(k) => k.id === kopplung.kontoId
					)?.name ?? 'Familie'}“.
				</p>
				<Feld
					id="anmerkung-{uid}"
					label="Anmerkung"
					pflicht
					hilfe="{text.length} von {ANMERKUNG_MAX} Zeichen"
					{fehler}
				>
					{#snippet children(a)}
						<textarea {...a} rows="3" maxlength={ANMERKUNG_MAX} bind:value={text}></textarea>
					{/snippet}
				</Feld>
				{#if kopplung.anmerkung}
					<p class="leise klein">Gespeichert am {datumText(kopplung.anmerkung.am)}.</p>
				{/if}
				<div class="aktion">
					<ErfolgKnopf
						ansage="Gespeichert"
						pruefen={() => !anmerkungFehler(text)}
						onaktion={speichern}
						variante="haupt"
						type="submit">Speichern</ErfolgKnopf
					>
					{#if kopplung.anmerkung}
						<Knopf variante="gefahr" onclick={() => (loeschenOffen = true)}>Löschen</Knopf>
					{/if}
				</div>
			</form>
		</Abschnitt>
	{/if}
</div>

<Bestaetigung
	bind:offen={loeschenOffen}
	rueckmeldung="loeschen"
	titel="Anmerkung löschen?"
	bestaetigenText="Löschen"
	gefaehrlich
	onbestaetigen={() => {
		melden(
			anmerkungLoeschen(kind.id, kopplung.kontoId)
				? 'Anmerkung gelöscht.'
				: 'Das war nicht möglich.'
		);
	}}
>
	Die Anmerkung wird gelöscht, auch für {kind.vorname} und die Leitung.
</Bestaetigung>

<style>
	.zurueck {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		font-weight: 700;
		text-decoration: none;
		margin-bottom: var(--abstand-1);
	}
	.blatt {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-3);
		max-width: 720px;
	}
	.termine {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.termine li {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
		overflow-wrap: anywhere;
	}
	.termine li:first-child {
		border-top: none;
		padding-top: 2px;
	}
	.termine li.abgesagt strong {
		text-decoration: line-through;
	}
	.wann {
		font-size: 14px;
		font-weight: 700;
		color: var(--akzent);
		font-variant-numeric: tabular-nums;
	}
	.ort {
		font-size: 14px;
		color: var(--text-leise);
	}
	.abgesagt-hinweis {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--warnung);
	}
	.zeilen {
		margin: 0;
		display: grid;
	}
	.zeilen > div {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.zeilen > div:first-child {
		border-top: none;
		padding-top: var(--abstand-1);
	}
	dt {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	dd {
		margin: 0;
		font-weight: 700;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-4);
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.nummer {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.anmerkung {
		display: grid;
		gap: var(--abstand-3);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.klein {
		font-size: var(--text-klein);
	}
	.aktion {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
</style>
