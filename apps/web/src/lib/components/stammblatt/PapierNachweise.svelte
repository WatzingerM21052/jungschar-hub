<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import PapierHochladen, { papierArten } from '#lib/components/stammblatt/PapierHochladen.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { papierLoeschen, papierWiderrufen } from '#lib/demo/papierAktionen.svelte.ts';
	import { demo, glRechtFehlt } from '#lib/demo/zustand.svelte.ts';
	import { tagPlus } from '#lib/leitung.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { widerrufWirksamAb } from '#lib/verwaltung/einwilligung.ts';
	import type { Kind, PapierArt, PapierNachweis } from '#lib/verwaltung/modell.ts';
	import {
		PAPIER_KORREKTUR_TAGE,
		papierDarfVerwalten,
		papierErlaubt,
		papierFotoSeite,
		papierZustimmung
	} from '#lib/verwaltung/papier.ts';
	import { fotoSeitePunkte, fotosZusammenfassung } from '#lib/verwaltung/fotos.ts';
	import { istVerwaltung, leitetGruppeVon } from '#lib/verwaltung/rechte.ts';
	import { datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Abschnitt „Zustimmungen“ im Stammblatt ohne Eltern-Konto (Paket 5b Task 5,
	 * Spez. §4.4): je Art eine Statuszeile, „Erklärung hochladen“ für die GL
	 * der Gruppe und die Verwaltung. Die Liste der Nachweise (mit Dateiname)
	 * sieht nur, wer `papierDarfVerwalten` darf: die Verwaltung immer, wer
	 * hochgeladen hat, die eigene Datei 7 Tage lang. Andere GL sehen nur die
	 * Statuszeilen. Gibt es inzwischen ein Eltern-Konto (oder ist „Ohne
	 * Eltern-Konto“ aus), bleibt der Abschnitt für die Verwaltung da (Gesamt-
	 * Review F2): ansehen, löschen und Widerruf eintragen, aber nicht mehr
	 * hochladen oder ersetzen.
	 */
	let { kind, stichtag }: { kind: Kind; stichtag: string } = $props();

	const person = $derived(ich());
	const verwaltung = $derived(istVerwaltung(person));
	// Ersetzen, Löschen und Hochladen sperrt das GL-Recht „Stammblatt“, Ansehen nie.
	const gesperrt = $derived(glRechtFehlt('stammblatt'));
	// Hochladen und Ersetzen nur, solange Papier die Eltern-Zustimmung ersetzt.
	const erlaubt = $derived(papierErlaubt(kind));
	const darfHochladen = $derived(
		erlaubt && !gesperrt && (verwaltung || leitetGruppeVon(person, kind, demo.gruppen))
	);

	const artText = (art: PapierArt) => papierArten.find((a) => a.id === art)?.text ?? art;

	function eintragVon(art: PapierArt): { am: string; widerrufenAm?: string } | undefined {
		if (art === 'datenschutz')
			return kind.einwilligung.datenschutz ? { am: kind.einwilligung.datenschutz } : undefined;
		if (art === 'gesundheit') return kind.einwilligung.gesundheit;
		// Fotos (Design-Runde D2): die Seite, die eine Erklärung setzt. Widerrufen,
		// wenn kein Punkt mehr gilt; das Datum ist der letzte Widerruf.
		const seite = kind.einwilligung.fotoSeiten?.[papierFotoSeite(kind, stichtag)];
		if (!seite) return undefined;
		if (fotoSeitePunkte(seite).size > 0) return { am: seite.am };
		const daten = Object.values(seite.punkte).flatMap((p) =>
			p?.widerrufenAm ? [p.widerrufenAm] : []
		);
		const erstes =
			Object.values(seite.punkte)
				.map((p) => p!.am)
				.sort()[0] ?? seite.am;
		return daten.length ? { am: erstes, widerrufenAm: daten.sort().at(-1) } : { am: seite.am };
	}

	// Gilt die Einwilligung, steht ein Haken-Icon vor dem Text (`haken`, Rework P1).
	function status(art: PapierArt): { haken: boolean; text: string } {
		const aktiv = papierZustimmung(kind, art);
		// Fotos (Design-Runde D2): dazu, was die Erklärung erlaubt.
		const fotos =
			art === 'fotos' && aktiv
				? ` · ${fotosZusammenfassung(fotoSeitePunkte(kind.einwilligung.fotoSeiten?.[papierFotoSeite(kind, stichtag)]))}`
				: '';
		if (aktiv) return { haken: true, text: `Papier, ${datumText(aktiv.datum)}${fotos}` };
		// Eine Foto-Seite ohne Punkte und ohne Widerruf heißt „Keine Fotos“ gewählt,
		// nicht „Eingewilligt“ (Review M-1).
		const fotoSeite =
			art === 'fotos' ? kind.einwilligung.fotoSeiten?.[papierFotoSeite(kind, stichtag)] : undefined;
		if (fotoSeite && Object.keys(fotoSeite.punkte).length === 0)
			return { haken: false, text: `Keine Fotos, gewählt am ${datumText(fotoSeite.am)}` };
		const eintrag = eintragVon(art);
		if (!eintrag) return { haken: false, text: 'fehlt' };
		if (eintrag.widerrufenAm) {
			// Nach einem Widerruf zeigt `einwilligung.papier` nicht mehr auf den
			// Nachweis: Die Papier-Quelle steht dann nur noch in `kind.papier`.
			const ausPapier = kind.papier?.some((n) => n.art === art && n.datum === eintrag.am);
			const widerruf = `widerrufen am ${datumText(eintrag.widerrufenAm)}`;
			return ausPapier
				? { haken: true, text: `Papier, ${datumText(eintrag.am)} · ${widerruf}` }
				: { haken: false, text: `Eingewilligt am ${datumText(eintrag.am)} · ${widerruf}` };
		}
		return { haken: true, text: `Eingewilligt am ${datumText(eintrag.am)}` };
	}

	const zeilen = $derived(
		papierArten.map((a) => ({
			art: a.id,
			text: a.text,
			status: status(a.id),
			// Nur die Verwaltung trägt einen Widerruf auf Papier ein (Brief der Eltern).
			widerruf:
				verwaltung &&
				(a.id === 'gesundheit' || a.id === 'fotos') &&
				papierZustimmung(kind, a.id) !== undefined &&
				!eintragVon(a.id)?.widerrufenAm
		}))
	);

	const nachweise = $derived(
		(kind.papier ?? []).filter((n) => papierDarfVerwalten(n, person, stichtag))
	);
	/** Wer widerrufen hat (Paket 5d): Das Dokument bleibt, der Widerruf steht dabei. */
	const widerrufVon = {
		selbst: 'vom Mitglied selbst',
		eltern: 'von den Eltern in der App',
		papier: 'auf Papier'
	} as const;
	const widerrufText = (w: NonNullable<PapierNachweis['widerrufen']>) =>
		`Widerrufen am ${datumText(w.am)} (${widerrufVon[w.von]})`;

	/** Letzter Tag, an dem die eigene Datei noch korrigiert werden kann. */
	const korrigierbarBis = (n: PapierNachweis) =>
		datumText(tagPlus(n.hochgeladenAm, PAPIER_KORREKTUR_TAGE - 1));

	// Hochladen und Ersetzen teilen sich einen Dialog.
	let hochladenOffen = $state(false);
	let ersetzen = $state<PapierNachweis | undefined>();
	function hochladen() {
		ersetzen = undefined;
		hochladenOffen = true;
	}

	let loeschenNachweis = $state<PapierNachweis | undefined>();
	let loeschenOffen = $state(false);
	function loeschen() {
		const n = loeschenNachweis;
		if (!n) return;
		melden(
			papierLoeschen(kind.id, n.id, stichtag) ? 'Erklärung gelöscht.' : 'Das war nicht möglich.'
		);
	}

	let widerrufArt = $state<'gesundheit' | 'fotos'>('gesundheit');
	let widerrufOffen = $state(false);
	const vorschau = $derived(
		widerrufArt === 'gesundheit' ? widerrufWirksamAb(kind.id, demo.termine, stichtag) : null
	);
	const letzterTag = (wirksamAb: string) => datumText(tagPlus(wirksamAb, -1));
	function widerrufEintragen() {
		const v = vorschau;
		if (!papierWiderrufen(kind.id, widerrufArt, stichtag)) {
			melden('Das war nicht möglich.');
			return;
		}
		melden(
			v?.titel
				? `Widerruf eingetragen. Die Notfallkarte bleibt bis ${letzterTag(v.datum)} sichtbar.`
				: 'Widerruf eingetragen.'
		);
	}
</script>

<div class="papier">
	<p class="leise">
		{#if erlaubt}
			Ohne Eltern-Konto kommen die Zustimmungen als unterschriebene Erklärung auf Papier.
		{:else}
			Hier stehen die früheren Erklärungen auf Papier. Neue lassen sich nur hochladen, solange es
			kein Eltern-Konto gibt.
		{/if}
	</p>

	<ul class="zeilen" aria-label="Zustimmungen von {kind.vorname}">
		{#each zeilen as z (z.art)}
			<li>
				<div class="was">
					<strong>{z.text}</strong>
					<span class="stand" class:fehlt={z.status.text === 'fehlt'}
						>{#if z.status.haken}<Icon name="check" groesse="1em" />
						{/if}{z.status.text}</span
					>
				</div>
				{#if z.widerruf}
					<MehrMenue
						bezeichnung={z.text}
						eintraege={[
							{
								text: 'Widerruf auf Papier eintragen…',
								aktion: () => {
									widerrufArt = z.art as 'gesundheit' | 'fotos';
									widerrufOffen = true;
								}
							}
						]}
					/>
				{/if}
			</li>
		{/each}
	</ul>

	{#if darfHochladen}
		<div class="aktion">
			<Knopf variante="haupt" onclick={hochladen}>Erklärung hochladen</Knopf>
		</div>
	{/if}

	{#if nachweise.length}
		<section class="nachweise" aria-label="Hochgeladene Erklärungen">
			<h3>Hochgeladene Erklärungen</h3>
			<ul>
				{#each nachweise as n (n.id)}
					<li>
						<div class="was">
							<strong>{artText(n.art)}, {datumText(n.datum)}</strong>
							<span class="stand">hochgeladen am {datumText(n.hochgeladenAm)} von {n.vonName}</span>
							<span class="datei">{n.dateiName}</span>
							{#if n.widerrufen}
								<span class="widerrufen">{widerrufText(n.widerrufen)}</span>
							{/if}
							{#if n.vonId === person.id && !verwaltung}
								<span class="frist"
									>Du kannst diese Datei bis {korrigierbarBis(n)} korrigieren.</span
								>
							{/if}
						</div>
						{#if !gesperrt}
							<MehrMenue
								bezeichnung="{artText(n.art)}, {datumText(n.datum)}"
								eintraege={[
									...(erlaubt
										? [
												{
													text: 'Ersetzen…',
													aktion: () => {
														ersetzen = n;
														hochladenOffen = true;
													}
												}
											]
										: []),
									{
										text: 'Löschen…',
										gefahr: true,
										aktion: () => {
											loeschenNachweis = n;
											loeschenOffen = true;
										}
									}
								]}
							/>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

<PapierHochladen {kind} {stichtag} nachweis={ersetzen} bind:offen={hochladenOffen} />

<Bestaetigung
	bind:offen={loeschenOffen}
	rueckmeldung="loeschen"
	titel="Erklärung löschen?"
	bestaetigenText="Löschen"
	gefaehrlich
	onbestaetigen={loeschen}
>
	{#if loeschenNachweis}
		<!-- Zeigt die Zustimmung auf einen anderen (neueren) Nachweis, bleibt sie beim Löschen eines älteren Belegs. -->
		{@const aktiv = kind.einwilligung.papier?.[loeschenNachweis.art]}
		{#if !aktiv || aktiv === loeschenNachweis.id}
			Die Erklärung wird gelöscht. Die Zustimmung zu {artText(loeschenNachweis.art)} gilt dann nicht mehr.
		{:else}
			Die Erklärung wird gelöscht. Die Zustimmung zu {artText(loeschenNachweis.art)} bleibt, sie stützt
			sich auf eine neuere Erklärung.
		{/if}
	{/if}
</Bestaetigung>

<Bestaetigung
	bind:offen={widerrufOffen}
	rueckmeldung="zuruecknehmen"
	titel="Widerruf zu {artText(widerrufArt)} eintragen?"
	bestaetigenText="Widerruf eintragen"
	gefaehrlich
	onbestaetigen={widerrufEintragen}
>
	<p>Trag das ein, wenn die Erziehungsberechtigten schriftlich widerrufen haben.</p>
	{#if widerrufArt === 'gesundheit'}
		{#if vorschau?.titel}
			<p>
				Die Notfallkarte bleibt bis Ende von {vorschau.titel} ({letzterTag(vorschau.datum)}) für die
				Lagerleitung sichtbar, damit {kind.vorname} sicher versorgt ist.
			</p>
			<p>Danach ist sie ausgeblendet. {kind.vorname} darf trotzdem überall mitmachen.</p>
		{:else}
			<p>
				Die Notfallkarte ist ab sofort ausgeblendet. {kind.vorname} darf trotzdem überall mitmachen.
			</p>
		{/if}
	{:else}
		<p>Ab sofort gibt es keine neuen Fotos von {kind.vorname}.</p>
	{/if}
</Bestaetigung>

<style>
	.papier {
		display: grid;
		gap: var(--abstand-2);
		min-width: 0;
	}
	.leise {
		margin: var(--abstand-1) 0 0;
		color: var(--text-leise);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-3);
		min-height: 52px;
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	li:first-child {
		border-top: none;
	}
	.was {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		flex: 1 1 auto;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.stand,
	.datei {
		font-size: 14px;
		color: var(--text-leise);
	}
	.stand.fehlt {
		color: var(--warnung);
		font-weight: 700;
	}
	.widerrufen {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--warnung);
	}
	.frist {
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--vorschlag-text);
	}
	.aktion {
		display: flex;
	}
	.nachweise {
		display: grid;
		gap: var(--abstand-1);
		padding-top: var(--abstand-2);
		border-top: 1px solid var(--farbe-linie);
	}
	h3 {
		margin: 0;
		font-size: var(--text-h3);
	}
	p {
		margin: 0 0 var(--abstand-2);
	}
</style>
