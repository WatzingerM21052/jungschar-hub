<script lang="ts">
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Umschalter from '#lib/components/Umschalter.svelte';
	import EinladungsLink from '#lib/components/gruppe/EinladungsLink.svelte';
	import { tagPlus } from '#lib/leitung.ts';
	import {
		demo,
		einwilligen,
		elternteilEinladen,
		loeschungBeantragen,
		sichtbarkeitSetzen,
		widerrufen
	} from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		mitgliedEntscheidetSelbst,
		widerrufLaeuftBis,
		widerrufWirksamAb,
		type MeinKindRechte
	} from '#lib/verwaltung/einwilligung.ts';
	import { istGueltig } from '#lib/verwaltung/gruppen.ts';
	import type { Kind, PapierArt } from '#lib/verwaltung/modell.ts';
	import { papierZustimmung } from '#lib/verwaltung/papier.ts';
	import { alterAm, datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Einwilligungen und Rechte (Paket 4, Spez. §4.2, §4.3, §4.5): Stand je
	 * Einwilligung mit Datum, Widerrufen und erneut Einwilligen, für
	 * Jugendliche „Was sehen deine Eltern?“ und die eigene Zustimmung zu Fotos,
	 * für Eltern „Zweites Elternteil einladen“, für alle „Löschung beantragen“.
	 * Wer was ändern darf, kommt aus `rechte` (dieselbe Regel wie im Zustand).
	 */
	let {
		kind,
		stichtag,
		rechte,
		istSelbst,
		istEltern
	}: {
		kind: Kind;
		stichtag: string;
		rechte: MeinKindRechte;
		/** Das angemeldete Konto ist das Kind selbst (Jugendliche, Mitglied ab 18). */
		istSelbst: boolean;
		/** Das angemeldete Konto ist ein Elternkonto. */
		istEltern: boolean;
	} = $props();

	const e = $derived(kind.einwilligung);
	const volljaehrig = $derived(mitgliedEntscheidetSelbst(kind, stichtag));
	const alter = $derived(kind.geburtsdatum ? alterAm(kind.geburtsdatum, stichtag) : undefined);
	// 14–17 mit eigenem Konto: eigene Zustimmung zu Fotos und die Sichtbarkeit (Spez. §4.3).
	const jugendlich = $derived(!!kind.selbst && alter !== undefined && alter >= 14 && alter <= 17);
	const laeuftBis = $derived(widerrufLaeuftBis(e, stichtag));
	const name = $derived(istSelbst ? 'dich' : kind.vorname);
	// Dativ („von dir“, nicht „von dich“) für den Fotos-Hinweis unten.
	const nameDativ = $derived(istSelbst ? 'dir' : kind.vorname);

	/** Letzter Tag, an dem die Notfallkarte bei laufendem Widerruf noch sichtbar ist. */
	const letzterTag = (wirksamAb: string) => datumText(tagPlus(wirksamAb, -1));

	// Ab 18 mit eigenem Konto zählt für Fotos nur die eigene Zustimmung (fotosErlaubt).
	const fotosArt = $derived<'fotos' | 'fotosSelbst'>(volljaehrig ? 'fotosSelbst' : 'fotos');

	type Art = 'gesundheit' | 'fotos' | 'fotosSelbst';
	let widerrufArt = $state<Art | null>(null);
	let widerrufOffen = $state(false);
	const vorschau = $derived(
		widerrufArt === 'gesundheit' ? widerrufWirksamAb(kind.id, demo.termine, stichtag) : null
	);

	function oeffneWiderruf(art: Art) {
		widerrufArt = art;
		widerrufOffen = true;
	}

	function widerrufBestaetigen() {
		if (!widerrufArt) return;
		const ergebnis = widerrufen(kind.id, widerrufArt, stichtag, demo.termine);
		if (!ergebnis) return;
		if (typeof ergebnis === 'object' && ergebnis.titel)
			melden(`Widerrufen. Die Notfallkarte bleibt bis ${letzterTag(ergebnis.wirksamAb)} sichtbar.`);
		else melden('Widerrufen.');
	}

	function zustimmen(art: 'datenschutz' | 'gesundheit' | 'fotos' | 'fotosSelbst') {
		if (einwilligen(kind.id, art, stichtag)) melden('Danke, eingewilligt.');
	}

	// Kommt die Zustimmung aus einer Papier-Erklärung (Paket 5b, Spez. §4.4),
	// steht „✓ Papier, {Datum}“ statt des normalen Datums. Einwilligen oder
	// Widerrufen hier löst die Papier-Quelle ab.
	function papierStand(art: PapierArt): string | undefined {
		const n = papierZustimmung(kind, art);
		return n ? `✓ Papier, ${datumText(n.datum)}` : undefined;
	}

	// Stand einer Einwilligung mit Widerruf, als Zeile.
	function stand(eintrag: { am: string; widerrufenAm?: string } | undefined): string {
		if (!eintrag) return 'Nicht eingewilligt';
		if (eintrag.widerrufenAm) return `Widerrufen am ${datumText(eintrag.widerrufenAm)}`;
		return `Eingewilligt am ${datumText(eintrag.am)}`;
	}
	const gesundheitStand = $derived(
		laeuftBis
			? `Widerrufen am ${datumText(e.gesundheit!.widerrufenAm!)}. Die Notfallkarte bleibt bis ${letzterTag(laeuftBis)} sichtbar.`
			: (papierStand('gesundheit') ?? stand(e.gesundheit))
	);

	// Sichtbarkeit für die Eltern (nur das Kind selbst, 14–17).
	const sichtbarkeit = $derived(kind.sichtbarFuerEltern ?? 'alles');
	function sichtbarkeitAendern(wert: 'alles' | 'zustimmungen') {
		if (sichtbarkeitSetzen(kind.id, wert, stichtag))
			melden(
				wert === 'alles'
					? 'Deine Eltern sehen wieder alles.'
					: 'Deine Eltern sehen jetzt nur noch Zustimmungen.'
			);
	}

	// Zweites Elternteil einladen (nur Eltern).
	const einladung = $derived(
		demo.einladungen.find(
			(x) =>
				x.kindId === kind.id &&
				(x.art ?? 'eltern') === 'eltern' &&
				!x.eingeloest &&
				istGueltig(x.erstellt, stichtag)
		)
	);
	function einladen() {
		if (elternteilEinladen(kind.id, stichtag)) melden('Neuer Einladungs-Link erstellt.');
	}

	// Löschung beantragen.
	const loeschanfrage = $derived(demo.loeschanfragen.find((l) => l.kindId === kind.id));
	let loeschenOffen = $state(false);
	const uid = $props.id();

	// Abgelehnte Löschanfrage (Paket 5a, Spez. §5): Datum des Antrags (ältere
	// Einträge ohne `antragVom`: Tag der Ablehnung) und Begründung ohne
	// doppelten Schlusspunkt im Satz.
	const ablehnung = $derived(
		kind.loeschAblehnung
			? {
					vom: datumText(kind.loeschAblehnung.antragVom ?? kind.loeschAblehnung.am),
					grund: kind.loeschAblehnung.begruendung.replace(/\.$/, '')
				}
			: undefined
	);
</script>

<div class="rechte">
	{#if jugendlich && istSelbst}
		<section class="block" aria-labelledby="sicht-{uid}">
			<h3 id="sicht-{uid}">Was sehen deine Eltern?</h3>
			<Umschalter
				bezeichnung="Was sehen deine Eltern?"
				optionen={[
					{ id: 'alles', label: 'Alles' },
					{ id: 'zustimmungen', label: 'Nur Zustimmungen' }
				]}
				bind:wert={() => sichtbarkeit, sichtbarkeitAendern}
			/>
			<p class="leise">
				{#if sichtbarkeit === 'alles'}
					Deine Eltern sehen dein Stammblatt und die Notfallkarte und können sie mit dir pflegen.
				{:else}
					Deine Eltern sehen nur noch Erlaubnisse und Einwilligungen, die sie geben müssen.
					Stammblatt und Notfallkarte pflegst du allein.
				{/if}
			</p>
		</section>
	{/if}

	<section class="block" aria-labelledby="einw-{uid}">
		<h3 id="einw-{uid}">Einwilligungen</h3>
		{#if !rechte.einwilligungen && istSelbst}
			<p class="leise">Datenschutz, Gesundheitsdaten und Fotos bestätigen deine Eltern.</p>
		{/if}
		<ul class="zeilen">
			<li>
				<div class="was">
					<strong>Datenschutzinfo</strong>
					<span class="stand"
						>{e.datenschutz
							? (papierStand('datenschutz') ?? `Bestätigt am ${datumText(e.datenschutz)}`)
							: 'Noch nicht bestätigt'}</span
					>
				</div>
			</li>

			<li>
				<div class="was">
					<strong>Gesundheitsdaten (Notfallkarte)</strong>
					<span class="stand" class:laeuft={!!laeuftBis}>{gesundheitStand}</span>
				</div>
				{#if rechte.einwilligungen}
					{#if e.gesundheit && !e.gesundheit.widerrufenAm}
						<Knopf
							variante="leise"
							aria-label="Gesundheitsdaten widerrufen"
							onclick={() => oeffneWiderruf('gesundheit')}>Widerrufen…</Knopf
						>
					{:else}
						<Knopf
							aria-label="{e.gesundheit ? 'Erneut einwilligen' : 'Einwilligen'}: Gesundheitsdaten"
							onclick={() => zustimmen('gesundheit')}
							>{e.gesundheit ? 'Erneut einwilligen' : 'Einwilligen'}</Knopf
						>
					{/if}
				{/if}
			</li>

			{#if fotosArt === 'fotos'}
				<li>
					<div class="was">
						<strong>Fotos{jugendlich ? ' (Zustimmung der Eltern)' : ''}</strong>
						<span class="stand">{papierStand('fotos') ?? stand(e.fotos)}</span>
					</div>
					{#if rechte.einwilligungen}
						{#if e.fotos && !e.fotos.widerrufenAm}
							<Knopf
								variante="leise"
								aria-label="Fotos widerrufen"
								onclick={() => oeffneWiderruf('fotos')}>Widerrufen…</Knopf
							>
						{:else}
							<Knopf
								aria-label="{e.fotos ? 'Erneut einwilligen' : 'Einwilligen'}: Fotos"
								onclick={() => zustimmen('fotos')}
								>{e.fotos ? 'Erneut einwilligen' : 'Einwilligen'}</Knopf
							>
						{/if}
					{/if}
				</li>
			{/if}

			{#if jugendlich || volljaehrig}
				<li>
					<div class="was">
						<strong
							>{volljaehrig
								? 'Fotos'
								: istSelbst
									? 'Fotos (deine Zustimmung)'
									: `Fotos (Zustimmung von ${kind.vorname})`}</strong
						>
						<span class="stand">{stand(e.fotosSelbst)}</span>
						{#if jugendlich}
							<span class="leise klein"
								>Fotos gibt es nur, wenn {istSelbst
									? 'du und deine Eltern'
									: `${kind.vorname} und ihr`} zustimmen.</span
							>
						{/if}
					</div>
					{#if istSelbst}
						{#if e.fotosSelbst && !e.fotosSelbst.widerrufenAm}
							<Knopf
								variante="leise"
								aria-label="Zustimmung zu Fotos widerrufen"
								onclick={() => oeffneWiderruf('fotosSelbst')}>Widerrufen…</Knopf
							>
						{:else}
							<Knopf onclick={() => zustimmen('fotosSelbst')}>Ich bin einverstanden</Knopf>
						{/if}
					{/if}
				</li>
			{/if}
		</ul>
	</section>

	{#if istEltern && !volljaehrig}
		<section class="block" aria-labelledby="einladen-{uid}">
			<h3 id="einladen-{uid}">Zweites Elternteil</h3>
			<p class="leise">
				Mit dem Link sieht und pflegt das zweite Elternteil {kind.vorname} genauso wie ihr. Der Link gilt
				14 Tage und lässt sich einmal einlösen.
			</p>
			{#if einladung}
				<EinladungsLink code={einladung.code} erstellt={einladung.erstellt} />
				<div class="aktion">
					<Knopf variante="leise" onclick={einladen}>Neuen Link erzeugen</Knopf>
				</div>
			{:else}
				<div class="aktion"><Knopf onclick={einladen}>Zweites Elternteil einladen</Knopf></div>
			{/if}
		</section>
	{/if}

	<section class="block" aria-labelledby="loeschen-{uid}">
		<h3 id="loeschen-{uid}">Daten löschen</h3>
		{#if loeschanfrage}
			<p class="leise">
				Löschung beantragt am {datumText(loeschanfrage.datum)}. Die Verantwortlichen bestätigen sie
				innerhalb eines Monats. Bis dahin bleibt alles, wie es ist.
			</p>
			<!-- Spez. §5: Angebot vor dem Löschen, den Abenteuer-Pass zu sichern. -->
			<p class="pass"><a href={resolve('/mehr/pass')}>Abenteuer-Pass vorher sichern</a></p>
		{:else}
			{#if ablehnung}
				<InfoBox>
					Eure Löschanfrage vom {ablehnung.vom} wurde nicht umgesetzt. Begründung: {ablehnung.grund}.
					Bei Fragen meldet euch bei der Jungschar-Leitung. Ihr könnt euch auch bei der
					Datenschutzbehörde beschweren oder gerichtlich dagegen vorgehen.
				</InfoBox>
			{/if}
			<p class="leise">
				Alle Daten über {name} werden gelöscht, wenn die Verantwortlichen den Antrag bestätigen.
			</p>
			<div class="aktion">
				<Knopf variante="gefahr" onclick={() => (loeschenOffen = true)}>Löschung beantragen</Knopf>
			</div>
		{/if}
	</section>
</div>

{#if widerrufArt}
	<Bestaetigung
		bind:offen={widerrufOffen}
		titel={widerrufArt === 'gesundheit' ? 'Gesundheitsdaten widerrufen?' : 'Fotos widerrufen?'}
		bestaetigenText="Widerrufen"
		gefaehrlich
		onbestaetigen={widerrufBestaetigen}
	>
		{#if widerrufArt === 'gesundheit'}
			{#if vorschau?.titel}
				<p>
					Die Notfallkarte bleibt bis Ende von {vorschau.titel} ({letzterTag(vorschau.datum)}) für
					die Lagerleitung sichtbar, damit {kind.vorname} sicher versorgt ist.
				</p>
				<p>
					Danach ist sie ausgeblendet. {istSelbst ? 'Du darfst' : `${kind.vorname} darf`} trotzdem überall
					mitmachen.
				</p>
			{:else}
				<p>
					Die Notfallkarte ist ab sofort ausgeblendet. {istSelbst
						? 'Du darfst'
						: `${kind.vorname} darf`}
					trotzdem überall mitmachen.
				</p>
			{/if}
		{:else}
			<p>Ab sofort gibt es keine neuen Fotos von {nameDativ}.</p>
			<p>
				{istSelbst
					? 'Alte Fotos werden nicht durchsucht. Nenn uns ein konkretes Foto, dann entfernen wir es. Gedrucktes bleibt.'
					: 'Alte Fotos werden nicht durchsucht. Nennt uns ein konkretes Foto, dann entfernen wir es. Gedrucktes bleibt.'}
			</p>
		{/if}
	</Bestaetigung>
{/if}

<Bestaetigung
	bind:offen={loeschenOffen}
	titel="Löschung beantragen?"
	bestaetigenText="Löschung beantragen"
	gefaehrlich
	onbestaetigen={() => {
		if (loeschungBeantragen(kind.id, stichtag)) melden('Löschung beantragt.');
	}}
>
	Die Verantwortlichen bekommen die Anfrage und bestätigen sie innerhalb eines Monats. Bis dahin
	bleibt alles, wie es ist.
</Bestaetigung>

<style>
	.rechte {
		display: grid;
		gap: 18px;
		max-width: 760px;
	}
	.block {
		display: grid;
		gap: 8px;
		min-width: 0;
	}
	.block + .block {
		padding-top: 16px;
		border-top: 1px solid var(--farbe-linie);
	}
	h3 {
		margin: 0;
		font-size: 16px;
	}
	.zeilen {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.zeilen li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 6px 12px;
		padding: 10px 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.zeilen li:first-child {
		border-top: none;
		padding-top: 2px;
	}
	.was {
		display: flex;
		flex-direction: column;
		gap: 2px;
		flex: 1 1 220px;
		min-width: 0;
	}
	.stand {
		font-size: 14px;
		color: var(--text-leise);
	}
	.stand.laeuft {
		color: var(--vorschlag-text);
		font-weight: 700;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.klein {
		font-size: 13px;
	}
	.aktion {
		display: flex;
	}
	.pass a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--akzent);
		font-weight: 700;
		text-underline-offset: 3px;
	}
	p {
		margin: 0 0 8px;
	}
	.rechte p {
		margin: 0;
	}
</style>
