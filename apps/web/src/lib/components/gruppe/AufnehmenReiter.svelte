<script lang="ts">
	import { tick } from 'svelte';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import GruppenCode from '#lib/components/gruppe/GruppenCode.svelte';
	import KindAnlegen from '#lib/components/gruppe/KindAnlegen.svelte';
	import NichtFreigeschaltet from '#lib/components/leitung/NichtFreigeschaltet.svelte';
	import {
		ausgehendeWechselAus,
		eingehendeWechselAnsicht,
		gruppePerId,
		kindPerId,
		wartendeAnmeldungen
	} from '#lib/demo/auswahl.svelte.ts';
	import {
		anmeldungAblehnen,
		anmeldungBestaetigen,
		demo,
		glRechtFehlt,
		wechselAblehnen,
		wechselAnnehmen,
		wechselZurueckziehen
	} from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import type { ProtokollAktion, Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';
	import { alterAm, datumText } from '#lib/verwaltung/stammblatt.ts';

	/*
	 * Paket 7d (Entwurf R4 „Aufnehmen“): links ein Stapel „Wartet auf euch“ –
	 * neue Anmeldungen über den Gruppen-Code und eingehende Wechsel gemeinsam,
	 * die älteste zuerst. Drei Briefe sind offen zu sehen, dann „Alle n
	 * anzeigen“ mit Blättern (nie eine endlose Liste, User 4.12.). Rechts
	 * „Neue Kinder holen“ (Kind anlegen, Gruppen-Code) und „Zuletzt
	 * entschieden“ aus dem Protokoll.
	 *
	 * Datenschutz wie bisher (Spez. §2.1): Eingehende Wechsel nur als schmale
	 * Projektion (Vorname, Initial, Alter), nie das Stammblatt; „Zuletzt
	 * entschieden“ nennt nur Vorname und Initial. Fakten auf dem Brief nur
	 * aus vorhandenen Daten (Alter zur Gruppe), nichts geraten.
	 *
	 * Fokus (Follow-up D): Nach einer Entscheidung auf „Wartet auf euch“,
	 * ist der Stapel leer, auf „Neue Kinder holen“.
	 */
	let { gruppe, stichtag }: { gruppe: Verwaltungsgruppe; stichtag: string } = $props();

	const SOFORT = 3;
	const SEITE = 20;
	const ZULETZT = 3;
	const UEBERFAELLIG_TAGE = 14;

	const uid = $props.id();
	const ohneAufnehmen = $derived(glRechtFehlt('aufnehmen'));
	const ohneWechsel = $derived(glRechtFehlt('wechsel'));

	const tageSeit = (datum: string) =>
		Math.max(0, Math.round((Date.parse(stichtag) - Date.parse(datum)) / 86_400_000));
	function wartetText(datum: string): string {
		const t = tageSeit(datum);
		if (t === 0) return 'seit heute';
		if (t === 1) return 'seit gestern';
		if (t < 14) return `seit ${t} Tagen`;
		return `wartet seit ${Math.floor(t / 7)} Wochen`;
	}
	type Fakt = { text: string; art: 'gut' | 'achtung' | 'info' };
	function alterFakt(alter: number | undefined): Fakt {
		if (alter === undefined) return { text: 'Alter offen', art: 'info' };
		const spanne = `${gruppe.alterVon}–${gruppe.alterBis}`;
		if (alter < gruppe.alterVon)
			return { text: `Jünger als die Gruppe (${spanne})`, art: 'achtung' };
		if (alter > gruppe.alterBis)
			return { text: `Älter als die Gruppe (${spanne})`, art: 'achtung' };
		return { text: 'Alter passt', art: 'gut' };
	}

	type Brief = {
		id: string;
		art: 'neu' | 'wechsel';
		name: string;
		vorname: string;
		alter?: number;
		von: string;
		datum: string;
		ueberfaellig: boolean;
		fakten: Fakt[];
	};
	const briefe = $derived.by((): Brief[] => {
		const neu: Brief[] = wartendeAnmeldungen(gruppe.id).map((a) => {
			const alter = a.geburtsdatum ? alterAm(a.geburtsdatum, stichtag) : undefined;
			return {
				id: a.id,
				art: 'neu',
				name: `${a.vorname} ${a.nachname}`,
				vorname: a.vorname,
				alter,
				von: `angemeldet von ${a.elternName} am ${datumText(a.datum)}`,
				datum: a.datum,
				ueberfaellig: tageSeit(a.datum) > UEBERFAELLIG_TAGE,
				fakten: [alterFakt(alter)]
			};
		});
		const wechsel: Brief[] = eingehendeWechselAnsicht(gruppe.id, stichtag).map((w) => ({
			id: w.id,
			art: 'wechsel',
			name: `${w.vorname} ${w.nachnameInitial}.`,
			vorname: w.vorname,
			alter: w.alter,
			von: `von Gruppe ${w.vonGruppeName}, vorgeschlagen von ${w.vonName} am ${datumText(w.datum)}`,
			datum: w.datum,
			ueberfaellig: w.ueberfaellig,
			fakten: [alterFakt(w.alter), { text: 'Stammblatt und Abzeichen ziehen mit', art: 'info' }]
		}));
		return [...neu, ...wechsel].sort((a, b) => a.datum.localeCompare(b.datum));
	});

	let alleZeigen = $state(false);
	let seite = $state(0);
	const seiten = $derived(Math.max(1, Math.ceil(briefe.length / SEITE)));
	const seiteJetzt = $derived(Math.min(seite, seiten - 1));
	const gezeigt = $derived(
		alleZeigen
			? briefe.slice(seiteJetzt * SEITE, (seiteJetzt + 1) * SEITE)
			: briefe.slice(0, SOFORT)
	);
	const rest = $derived(briefe.length - SOFORT);
	const gesperrt = (b: Brief) => (b.art === 'neu' ? ohneAufnehmen : ohneWechsel);

	const ausgehend = $derived(
		ausgehendeWechselAus(gruppe.id).map((w) => {
			const kind = kindPerId(w.kindId);
			return {
				id: w.id,
				name: kind ? `${kind.vorname} ${kind.nachname.slice(0, 1)}.` : 'Kind',
				ziel: gruppePerId(w.nachGruppe)?.name ?? w.nachGruppe,
				datum: w.datum
			};
		})
	);

	/* Entscheiden: Annehmen direkt mit Rückmeldung, Ablehnen nur nach Rückfrage. */
	/** Brief, dessen Hauptknopf gerade seine Rückmeldung zeigt: Nachbarknopf gesperrt. */
	let laeuft = $state<string | null>(null);
	const laeuftIn = (id: string) => (an: boolean) => {
		laeuft = an ? id : laeuft === id ? null : laeuft;
	};
	let wartetTitel = $state<HTMLElement>();
	let holenTitel = $state<HTMLElement>();
	async function nachAenderung() {
		await tick();
		if (wartetTitel?.isConnected && briefe.length) wartetTitel.focus();
		else holenTitel?.focus();
	}
	async function annehmen(b: Brief) {
		const ok = b.art === 'neu' ? !!anmeldungBestaetigen(b.id) : wechselAnnehmen(b.id);
		if (ok) {
			melden(`${b.vorname} ist jetzt in der Gruppe.`);
			await nachAenderung();
		} else if (b.art === 'wechsel') melden('Diesen Wechsel gibt es nicht mehr.');
	}
	let abzulehnen = $state<Brief>();
	let rueckfrage = $state(false);
	function ablehnenFragen(b: Brief) {
		abzulehnen = b;
		rueckfrage = true;
	}
	async function ablehnen() {
		const b = abzulehnen;
		if (!b) return;
		const ok = b.art === 'neu' ? anmeldungAblehnen(b.id) : wechselAblehnen(b.id);
		if (ok) {
			melden(b.art === 'neu' ? 'Anmeldung abgelehnt.' : 'Wechsel abgelehnt.');
			await nachAenderung();
		}
	}
	function zurueckziehen(id: string) {
		if (wechselZurueckziehen(id)) melden('Wechsel zurückgezogen.');
	}

	/* Zuletzt entschieden: aus dem Protokoll, nur diese Gruppe, nur Vorname und Initial. */
	const ENTSCHEIDUNGEN: Partial<Record<ProtokollAktion, { text: string; gut: boolean }>> = {
		'anmeldung-bestaetigt': { text: 'aufgenommen', gut: true },
		'anmeldung-abgelehnt': { text: 'Anmeldung abgelehnt', gut: false },
		'wechsel-angenommen': { text: 'Wechsel angenommen', gut: true },
		'wechsel-abgelehnt': { text: 'Wechsel abgelehnt', gut: false }
	};
	const kurzName = (voll?: string) => {
		if (!voll) return '';
		const [vor, ...rest] = voll.split(' ');
		const nach = rest.at(-1);
		return nach ? `${vor} ${nach.slice(0, 1)}.` : vor;
	};
	const zuletzt = $derived(
		demo.protokoll
			.filter((e) => {
				if (!ENTSCHEIDUNGEN[e.aktion]) return false;
				return e.aktion === 'anmeldung-bestaetigt'
					? (e.gruppeIds ?? []).includes(gruppe.id)
					: e.gruppeId === gruppe.id;
			})
			.toSorted((a, b) => b.zeit - a.zeit)
			.slice(0, ZULETZT)
			.map((e) => ({
				id: e.id,
				name: kurzName(e.kindName),
				...ENTSCHEIDUNGEN[e.aktion]!,
				wann: new Date(e.zeit).toLocaleDateString('de-AT', { day: 'numeric', month: 'numeric' }),
				wer: e.werName
			}))
	);
</script>

<div class="aufnehmen-reiter">
	<section class="warten" aria-labelledby="wartet-{uid}">
		<div class="kopf">
			<h2 class="abschnitt" id="wartet-{uid}" tabindex="-1" bind:this={wartetTitel}>
				Wartet auf euch
			</h2>
			{#if briefe.length}
				<span class="anzahl">{briefe.length}<span class="unsichtbar"> offen</span></span>
				<span class="reihenfolge">älteste zuerst</span>
			{/if}
		</div>

		{#if briefe.length === 0}
			<p class="erledigt">Alles erledigt – gerade wartet niemand auf euch.</p>
		{:else}
			<ul class="briefe">
				{#each gezeigt as b (b.id)}
					<li class="brief" class:wechsel={b.art === 'wechsel'}>
						<div class="band" aria-hidden="true"></div>
						<div class="inhalt">
							<span class="symbol" aria-hidden="true">
								<Icon name={b.art === 'neu' ? 'mail' : 'arrow-left-right'} groesse={24} />
							</span>
							<div class="text">
								<span class="marken">
									<span class="marke art">{b.art === 'neu' ? 'Neue Anmeldung' : 'Wechsel'}</span>
									<span class="marke" class:alt={b.ueberfaellig}
										>{b.ueberfaellig ? 'seit über 2 Wochen offen' : wartetText(b.datum)}</span
									>
								</span>
								<strong class="name"
									>{b.name}{#if b.alter !== undefined}<span class="alter"
											>{` · ${b.alter} Jahre`}</span
										>{/if}</strong
								>
								<span class="von">{b.von}</span>
								<ul class="fakten" aria-label="Auf einen Blick">
									{#each b.fakten as f (f.text)}
										<li class="fakt {f.art}">
											{#if f.art === 'gut'}<Icon
													name="check"
													groesse={12}
												/>{:else if f.art === 'achtung'}<Icon
													name="circle-alert"
													groesse={12}
												/>{/if}
											{f.text}
										</li>
									{/each}
								</ul>
							</div>
						</div>
						{#if !gesperrt(b)}
							<div class="knoepfe">
								<Knopf
									aria-disabled={laeuft === b.id || undefined}
									onclick={() => {
										if (laeuft !== b.id) ablehnenFragen(b);
									}}>Ablehnen<span class="unsichtbar"> {b.name}</span></Knopf
								>
								<ErfolgKnopf
									variante="haupt"
									art="aufnehmen"
									ansage={b.art === 'neu' ? 'Aufgenommen' : 'Angenommen'}
									onlaeuft={laeuftIn(b.id)}
									onaktion={() => annehmen(b)}
									>{b.art === 'neu' ? 'Aufnehmen' : 'Annehmen'}<span class="unsichtbar">
										{b.name}</span
									></ErfolgKnopf
								>
							</div>
						{/if}
					</li>
				{/each}
			</ul>
			{#if (ohneAufnehmen && briefe.some((b) => b.art === 'neu')) || (ohneWechsel && briefe.some((b) => b.art === 'wechsel'))}
				<NichtFreigeschaltet />
			{/if}
			{#if !alleZeigen && rest > 0}
				<button type="button" class="mehr" onclick={() => (alleZeigen = true)}
					>Alle {briefe.length} anzeigen</button
				>
			{:else if alleZeigen && seiten > 1}
				<Blaettern
					seite={seiteJetzt}
					proSeite={SEITE}
					gesamt={briefe.length}
					was="Anfragen"
					onseite={(s) => (seite = s)}
				/>
			{/if}
		{/if}

		{#if ausgehend.length}
			<section class="ausgehend" aria-labelledby="aus-{uid}">
				<h3 class="klein-gross" id="aus-{uid}">Von euch vorgeschlagen</h3>
				<ul>
					{#each ausgehend as w (w.id)}
						<li>
							<span class="aus-text">
								<strong
									>{w.name}
									<Icon name="chevron-right" groesse="1em" /><span class="unsichtbar">zu</span>
									{w.ziel}</strong
								>
								<span class="von"
									>vorgeschlagen am {datumText(w.datum)}, wartet auf die Leitung der Gruppe {w.ziel}</span
								>
							</span>
							{#if !ohneWechsel}
								<ErfolgKnopf
									art="zurueckziehen"
									ansage="Zurückgezogen"
									onaktion={() => zurueckziehen(w.id)}>Zurückziehen</ErfolgKnopf
								>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</section>

	<section class="holen" aria-labelledby="holen-{uid}">
		<h2 class="abschnitt" id="holen-{uid}" tabindex="-1" bind:this={holenTitel}>
			Neue Kinder holen
		</h2>
		{#if ohneAufnehmen}
			<NichtFreigeschaltet />
		{:else}
			<GruppenCode {gruppe} {stichtag} />
			<KindAnlegen {gruppe} {stichtag} karte />
		{/if}

		{#if zuletzt.length}
			<section class="zuletzt" aria-labelledby="zuletzt-{uid}">
				<h3 class="klein-gross" id="zuletzt-{uid}">Zuletzt entschieden</h3>
				<ul>
					{#each zuletzt as z (z.id)}
						<li>
							<span class="punkt" class:gut={z.gut} aria-hidden="true"
								><Icon name={z.gut ? 'check' : 'x'} groesse={14} /></span
							>
							<span>{z.name ? `${z.name} · ` : ''}{z.text} am {z.wann} von {z.wer}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</section>
</div>

<Bestaetigung
	bind:offen={rueckfrage}
	rueckmeldung="ablehnen"
	titel={abzulehnen?.art === 'wechsel'
		? `Wechsel von ${abzulehnen.vorname} ablehnen?`
		: `Anmeldung von ${abzulehnen?.vorname ?? ''} ablehnen?`}
	bestaetigenText="Ablehnen"
	gefaehrlich
	onbestaetigen={ablehnen}
>
	{#if abzulehnen?.art === 'wechsel'}
		{abzulehnen.vorname} bleibt in der bisherigen Gruppe. Deren Leitung sieht, dass ihr abgelehnt habt.
	{:else}
		Die Anmeldung verschwindet, {abzulehnen?.vorname ?? 'das Kind'} kommt nicht in die Gruppe. Die Eltern
		bekommen Bescheid und können ihr Kind später wieder anmelden.
	{/if}
</Bestaetigung>

<style>
	.aufnehmen-reiter {
		container-type: inline-size;
		display: grid;
		gap: var(--abstand-5);
		align-items: start;
	}
	@media (min-width: 960px) {
		.aufnehmen-reiter {
			grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
		}
	}
	section {
		min-width: 0;
	}
	.warten,
	.holen {
		display: grid;
		gap: var(--abstand-3);
	}
	.kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--abstand-2);
	}
	.abschnitt {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.abschnitt:focus {
		outline: none;
	}
	.anzahl {
		padding: 1px 10px;
		border-radius: var(--radius-pille);
		background: var(--farbe-ocker-dunkel);
		color: var(--akzent-text);
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.reihenfolge {
		margin-left: auto;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.erledigt {
		margin: 0;
		padding: var(--abstand-5) var(--abstand-4);
		border: 2px dashed var(--farbe-linie);
		border-radius: var(--radius-gross);
		text-align: center;
		color: var(--text-leise);
	}
	.briefe {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	.brief {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: 6px 6px var(--radius-gross) var(--radius-gross);
		overflow: hidden;
		box-shadow: 0 16px 30px -24px rgb(110 82 38 / 0.6);
	}
	/* Luftpost-Rand: neu ocker/petrol, Wechsel petrol/ocker. */
	.band {
		height: 7px;
		background: repeating-linear-gradient(
			135deg,
			var(--farbe-ocker-dunkel) 0 14px,
			var(--flaeche) 14px 24px,
			var(--akzent) 24px 38px,
			var(--flaeche) 38px 48px
		);
	}
	.wechsel .band {
		background: repeating-linear-gradient(
			135deg,
			var(--akzent) 0 14px,
			var(--flaeche) 14px 24px,
			var(--farbe-ocker-dunkel) 24px 38px,
			var(--flaeche) 38px 48px
		);
	}
	.inhalt {
		display: flex;
		gap: var(--abstand-3);
		align-items: flex-start;
		padding: var(--abstand-3) var(--abstand-4) 0;
	}
	.symbol {
		flex: none;
		width: 44px;
		height: 44px;
		border-radius: var(--radius-mittel);
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--akzent-hell);
		color: var(--akzent);
	}
	.wechsel .symbol {
		background: var(--warnung-flaeche);
		color: var(--farbe-ocker-dunkel);
	}
	@container (max-width: 420px) {
		.symbol {
			display: none;
		}
	}
	.text {
		flex: 1;
		min-width: 0;
		display: grid;
		gap: 3px;
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.marke {
		padding: 2px 8px;
		border-radius: 6px;
		background: var(--flaeche-zart);
		color: var(--text-leise);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.marke.art {
		text-transform: uppercase;
		letter-spacing: 0.07em;
		font-size: var(--text-etikett);
		color: var(--text-stark);
	}
	.marke.alt {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.name {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.2;
	}
	.alter {
		font-family: var(--schrift-text);
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.von {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fakten {
		list-style: none;
		margin: var(--abstand-1) 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.fakt {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 3px 8px;
		border-radius: 7px;
		font-size: var(--text-etikett);
		font-weight: 700;
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.fakt.gut {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.fakt.achtung {
		background: var(--warnung-flaeche);
		color: var(--warnung);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--abstand-2);
		padding: var(--abstand-3) var(--abstand-4);
	}
	@container (max-width: 420px) {
		.knoepfe > :global(*) {
			flex: 1 1 0;
		}
	}
	.mehr {
		min-height: 44px;
		border: 1.5px dashed var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: transparent;
		color: var(--farbe-ocker-dunkel);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.mehr:hover {
		background: var(--flaeche);
	}
	.mehr:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.klein-gross {
		margin: 0;
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.07em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.ausgehend,
	.zuletzt {
		display: grid;
		gap: var(--abstand-2);
		margin-top: var(--abstand-2);
	}
	.ausgehend ul,
	.zuletzt ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.ausgehend li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-3);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
	}
	.aus-text {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.zuletzt li {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		padding: var(--abstand-2) var(--abstand-3);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		font-size: var(--text-mittel);
	}
	.punkt {
		flex: none;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--text-leise);
		color: var(--akzent-text);
	}
	.punkt.gut {
		background: var(--erfolg);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
