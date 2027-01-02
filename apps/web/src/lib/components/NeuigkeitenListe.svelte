<script lang="ts" module>
	export type NeuigkeitenFilter = 'alle' | 'infos' | 'briefe' | 'aktionen' | 'alben';
	export const NEUIGKEITEN_FILTER: readonly NeuigkeitenFilter[] = [
		'alle',
		'infos',
		'briefe',
		'aktionen',
		'alben'
	];
</script>

<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Umfragen from '#lib/components/umfragen/Umfragen.svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import FilterChips from '#lib/components/FilterChips.svelte';
	import InfoBrief from '#lib/components/neuigkeiten/InfoBrief.svelte';
	import NeuigkeitEintrag from '#lib/components/neuigkeiten/NeuigkeitEintrag.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import { gruppiert, monatTitel, stempel, wochenTitel } from '#lib/neuigkeiten/gruppieren.ts';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { infoImArchiv } from '#lib/demo/archiv.svelte.ts';
	import { meineNeuigkeiten } from '#lib/demo/neuigkeitenJetzt.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { postErreichbar, postLaden, serverPost } from '#lib/echt/post.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { NEUIGKEIT_TAGE, type Neuigkeit } from '#lib/neuigkeiten.ts';
	import {
		istGelesen,
		sichtbareBriefe,
		sichtbareInfos,
		type MeineInfo
	} from '#lib/post/meine.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';

	/*
	 * Neuigkeiten und Infos in einer Liste (Paket 3, Vorschlag 30.11.):
	 * Filter „Alle · Infos der Leitung · Aktionen · Alben“. Eingebunden in
	 * `/neuigkeiten` (gemeinsamer Bereich) und `/mehr/infos` (Familienbereich,
	 * seit 6.12. ebenfalls „Alle“ vorgewählt, ohne Umleitung: so bleiben Doppelrolle,
	 * Navigation und alte `#<id>`-Links unverändert).
	 *
	 * - „Alle“, „Aktionen“, „Alben“: die Neuigkeiten der letzten 30 Tage.
	 * - „Infos der Leitung“: alle Infos an die Gruppen der eigenen Kinder, die
	 *   noch nicht im Archiv stehen (90 Tage), dazu der Archiv-Knopf.
	 * Infos klappen in der Liste auf und gelten dann als gelesen (Spez. §3.5);
	 * „#<id>“ öffnet eine Info direkt. Den Filter „Infos“ haben Eltern (Infos
	 * an die Gruppen ihrer Kinder) und seit Paket 4 die Leitung (Infos an die
	 * Gruppen, die sie sieht, ohne Gelesen-Marke); Jugendliche nicht.
	 */
	let {
		filter = $bindable('alle'),
		onfilter
	}: {
		filter?: NeuigkeitenFilter;
		/** Nach einem Wechsel des Filters, z. B. um ihn in die Adresse zu schreiben. */
		onfilter?: (f: NeuigkeitenFilter) => void;
	} = $props();

	const heute = demoStichtag(tagSchluessel(new Date()));
	const leitung = $derived(demo.rolle === 'leitung');
	// Paket 4 (30.11.): Die Leitung sieht die Infos an ihre Gruppen, ohne „Neu“-Marke.
	// Im echten Konto entscheidet der Server, wer Infos bekommt.
	const mitInfos = $derived(demo.rolle !== 'jugend' || geraet.echt);
	onMount(() => {
		if (geraet.echt) void postLaden();
	});
	const neuigkeiten = $derived(meineNeuigkeiten(heute));
	const infos = $derived(
		mitInfos
			? sichtbareInfos()
					.filter((i) => !infoImArchiv(i.zeit))
					.sort((a, b) => b.zeit.localeCompare(a.zeit))
			: []
	);

	const infoUngelesen = (i: MeineInfo) => i.bekommt && !istGelesen('info', i.id);
	// Ungelesene Infos der Familie (nur „Gelesen“ zählt), als Zahl am Chip.
	const ungelesenZahl = $derived(infos.filter(infoUngelesen).length);
	// Elternbriefe (Block F1): ungelesen nur für Familien, wie bei den Infos.
	const briefeNeuIds = $derived(
		sichtbareBriefe()
			.filter((b) => b.bekommt && !istGelesen('brief', b.id))
			.map((b) => `brief:${b.id}`)
	);
	const briefUngelesen = (n: Neuigkeit) => briefeNeuIds.includes(n.id);
	const briefeNeu = $derived(neuigkeiten.filter(briefUngelesen).length);
	// Ohne Infos (Jugendliche) gibt es den Filter nicht; ein vorgewählter fällt auf „Alle“.
	const wirksam = $derived<NeuigkeitenFilter>(filter === 'infos' && !mitInfos ? 'alle' : filter);
	const optionen = $derived([
		{ id: 'alle' as const, label: 'Alle' },
		...(mitInfos
			? [
					{
						id: 'infos' as const,
						label: ungelesenZahl ? `Infos der Leitung · ${ungelesenZahl} neu` : 'Infos der Leitung'
					}
				]
			: []),
		...(neuigkeiten.some((n) => n.art === 'brief') || filter === 'briefe'
			? [
					{
						id: 'briefe' as const,
						label: briefeNeu ? `Elternbriefe · ${briefeNeu} neu` : 'Elternbriefe'
					}
				]
			: []),
		{ id: 'aktionen' as const, label: 'Aktionen' },
		{ id: 'alben' as const, label: 'Alben' }
	] satisfies { id: NeuigkeitenFilter; label: string }[]);
	function waehlen(f: NeuigkeitenFilter) {
		if (f === filter) return;
		filter = f;
		onfilter?.(f);
	}

	type Zeile = { art: 'info'; info: MeineInfo; zeit: string } | { art: 'link'; n: Neuigkeit };
	const infoVon = (n: Neuigkeit) =>
		n.art === 'info' ? sichtbareInfos().find((i) => `info:${i.id}` === n.id) : undefined;
	const zeilen = $derived.by((): Zeile[] => {
		if (wirksam === 'infos') return infos.map((info) => ({ art: 'info', info, zeit: info.zeit }));
		const art =
			wirksam === 'aktionen'
				? 'aktion'
				: wirksam === 'alben'
					? 'album'
					: wirksam === 'briefe'
						? 'brief'
						: null;
		return neuigkeiten
			.filter((n) => !art || n.art === art)
			.map((n): Zeile => {
				const info = infoVon(n);
				return info ? { art: 'info', info, zeit: info.zeit } : { art: 'link', n };
			});
	});

	// Jede Größe passt (Nacht-Durchsicht 6.12.): 30 je Seite, jeder Filter beginnt vorne.
	const PRO_SEITE = 30;
	let seite = $state(0);
	$effect(() => {
		void wirksam;
		seite = 0;
	});
	const seiteJetzt = $derived(
		Math.min(seite, Math.max(0, Math.ceil(zeilen.length / PRO_SEITE) - 1))
	);
	const sichtbar = $derived(zeilen.slice(seiteJetzt * PRO_SEITE, (seiteJetzt + 1) * PRO_SEITE));

	const untertitel = $derived(
		wirksam === 'infos'
			? leitung
				? 'Was an deine Gruppen gegangen ist, von allen Leiter*innen.'
				: 'Nachrichten der Leitung an die Gruppen deiner Kinder.'
			: `Was in den letzten ${NEUIGKEIT_TAGE} Tagen dazugekommen ist.`
	);
	const leer = $derived(
		wirksam === 'infos'
			? { titel: 'Keine Infos', text: 'Sobald die Leitung etwas schickt, steht es hier.' }
			: wirksam === 'aktionen'
				? { titel: 'Keine neuen Aktionen', text: 'Neue Aktionen zum Anmelden stehen dann hier.' }
				: wirksam === 'alben'
					? { titel: 'Keine neuen Alben', text: 'Neue Fotoalben stehen dann hier.' }
					: wirksam === 'briefe'
						? {
								titel: 'Keine neuen Elternbriefe',
								text: 'Briefe der Leitung an deine Gruppen stehen dann hier.'
							}
						: {
								titel: 'Gerade gibt es nichts Neues.',
								text: 'Neue Infos, Elternbriefe, Aktionen und Alben stehen dann hier.'
							}
	);

	const datum = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'short'
	});

	// „#<id>“ (aus „Bitte erledigen“, Glocke, Startseite) öffnet die Info direkt.
	// Liegt sie nicht in der Liste (älter als 30 Tage), wechselt der Filter auf „Infos“.
	let offen = $state<string | null>(null);
	let gesprungen: string | null = null;
	$effect(() => {
		const id = decodeURIComponent(location.hash.slice(1));
		if (!id) return;
		const stelle = zeilen.findIndex((z) => z.art === 'info' && z.info.id === id);
		if (stelle < 0) {
			if (wirksam !== 'infos' && infos.some((i) => i.id === id)) waehlen('infos');
			return;
		}
		offen = id;
		// Die Info kann auf einer späteren Seite liegen (nur beim ersten Mal hinspringen).
		if (gesprungen !== id) {
			gesprungen = id;
			seite = Math.floor(stelle / PRO_SEITE);
		}
		tick().then(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
	});

	// Design aus den Einstellungen (User 6.12.): Zeitleiste ist Standard.
	const ansicht = $derived(design('neuigkeiten'));
	const zeitVon = (z: Zeile) => (z.art === 'info' ? z.info.zeit : z.n.zeit);
	const schluessel = (z: Zeile) => (z.art === 'info' ? `info:${z.info.id}` : z.n.id);
	const wann = (z: Zeile) => datum.format(new Date(zeitVon(z)));
	const langesDatum = new Intl.DateTimeFormat('de-AT', {
		weekday: 'long',
		day: 'numeric',
		month: 'long'
	});
	// Erst das Neue: ungelesene Infos der Familie obenauf, der Rest nach Woche.
	const neu = $derived(
		sichtbar.filter((z) => (z.art === 'info' ? infoUngelesen(z.info) : briefUngelesen(z.n)))
	);
	const rest = $derived(sichtbar.filter((z) => !neu.includes(z)));
</script>

<SeitenKopf
	archiv={wirksam === 'infos' ? 'infos' : undefined}
	titel="Neuigkeiten"
	{untertitel}
	schmal
/>

<div class="filter">
	<FilterChips bezeichnung="Zeigen" {optionen} bind:wert={() => wirksam, (f) => waehlen(f)} />
</div>

{#snippet eintrag(z: Zeile, form: 'karte' | 'zeile' | 'ticket' | 'foto')}
	{#if z.art === 'info'}
		<InfoBrief
			info={z.info}
			{leitung}
			offen={offen === z.info.id}
			form={form === 'ticket' || form === 'foto' ? 'zettel' : 'brief'}
		/>
	{:else}
		<NeuigkeitEintrag
			n={z.n}
			form={z.n.art === 'album' && form === 'ticket' ? 'foto' : form}
			wann={wann(z)}
			ungelesen={briefUngelesen(z.n)}
		/>
	{/if}
{/snippet}

{#if wirksam === 'alle'}<Umfragen />{/if}

<div class="neuigkeiten">
	{#if geraet.echt && !postErreichbar()}
		<p class="nicht-aktuell" role="status">
			<Icon name="triangle-alert" groesse={18} />
			<span
				>{serverPost()
					? 'Der Server ist gerade nicht erreichbar. Vielleicht fehlt etwas Neues.'
					: 'Infos und Elternbriefe sind gerade nicht erreichbar.'}</span
			>
			<Knopf variante="leise" onclick={() => void postLaden()}>Noch einmal versuchen</Knopf>
		</p>
	{/if}
	{#if zeilen.length === 0}
		<Leer bild="lichtung" titel={leer.titel} text={leer.text} />
	{:else if ansicht === 'brett'}
		<ul class="brett hell-bleiben" aria-label="Neuigkeiten">
			{#each sichtbar as z (schluessel(z))}
				<li>{@render eintrag(z, 'ticket')}</li>
			{/each}
		</ul>
	{:else if ansicht === 'neu-zuerst'}
		{#if neu.length}
			<section class="neu-block" aria-labelledby="neu-titel">
				<h2 id="neu-titel" class="gruppen-titel gross">
					Neu für dich <span class="zahl">{neu.length}</span>
				</h2>
				<ul class="stapel">
					{#each neu as z (schluessel(z))}
						<li>{@render eintrag(z, 'karte')}</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#each gruppiert(rest, (z) => wochenTitel(zeitVon(z), heute)) as g, i (i)}
			<section class="woche" aria-label={g.titel}>
				<h2 class="gruppen-titel">{g.titel}</h2>
				<ul class="stapel">
					{#each g.eintraege as z (schluessel(z))}
						<li class:kasten={z.art !== 'info'}>{@render eintrag(z, 'zeile')}</li>
					{/each}
				</ul>
			</section>
		{/each}
	{:else}
		{#each gruppiert(sichtbar, (z) => monatTitel(zeitVon(z), heute)) as g, i (i)}
			<section class="monat" aria-label={g.titel}>
				<h2 class="gruppen-titel">{g.titel}</h2>
				<ol class="zeitleiste">
					{#each g.eintraege as z (schluessel(z))}
						{@const st = stempel(zeitVon(z))}
						<li>
							<time class="stempel hell-bleiben" datetime={zeitVon(z).slice(0, 10)}
								><span aria-hidden="true"><small>{st.tag}</small><b>{st.zahl}</b></span><span
									class="unsichtbar">{langesDatum.format(new Date(zeitVon(z)))}</span
								></time
							>
							<div class="karte-platz">{@render eintrag(z, 'karte')}</div>
						</li>
					{/each}
				</ol>
			</section>
		{/each}
	{/if}
	{#if zeilen.length > PRO_SEITE}
		<div class="blaettern">
			<Blaettern
				seite={seiteJetzt}
				proSeite={PRO_SEITE}
				gesamt={zeilen.length}
				was="Neuigkeiten"
				onseite={(s) => {
					seite = s;
					window.scrollTo({ top: 0 });
				}}
			/>
		</div>
	{/if}
</div>

<style>
	.nicht-aktuell {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin: 0 0 1rem;
		padding: 0.5rem 0.875rem;
		border: 1px solid var(--karte-rand);
		border-radius: 0.75rem;
		background: var(--flaeche);
	}
	.nicht-aktuell span {
		flex: 1 1 12rem;
	}
	.neuigkeiten {
		container: neuigkeiten / inline-size;
		max-width: 820px;
	}
	.filter {
		max-width: 820px;
		margin-bottom: var(--abstand-3);
	}
	.blaettern {
		margin-top: var(--abstand-4);
	}
	ul,
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.gruppen-titel {
		margin: 0 0 var(--abstand-2);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.gruppen-titel.gross {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-h3);
		letter-spacing: 0;
		text-transform: none;
		color: var(--text);
	}
	.zahl {
		display: inline-grid;
		place-items: center;
		min-width: 22px;
		height: 22px;
		padding: 0 6px;
		border-radius: var(--radius-pille);
		background: var(--hinweis);
		color: var(--auf-hinweis);
		font-size: var(--text-klein);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Zeitleiste: Datumsstempel links an einer gestrichelten Spur. */
	.monat + .monat {
		margin-top: var(--abstand-4);
	}
	.zeitleiste {
		position: relative;
		display: grid;
		gap: var(--abstand-3);
	}
	.zeitleiste::before {
		content: '';
		position: absolute;
		left: 31px;
		top: 8px;
		bottom: 8px;
		border-left: 2px dashed var(--papier-rand);
	}
	.zeitleiste > li {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		gap: var(--abstand-3);
		align-items: start;
	}
	.stempel {
		position: relative;
		width: 64px;
		padding: 6px 0 7px;
		border: 1px solid var(--papier-rand);
		border-radius: 10px;
		background: var(--papier);
		text-align: center;
	}
	.stempel small {
		display: block;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.12em;
		color: var(--zweit-text);
	}
	.stempel b {
		display: block;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
		line-height: 1;
	}
	.karte-platz {
		min-width: 0;
	}
	@container neuigkeiten (max-width: 520px) {
		.zeitleiste::before {
			left: 23px;
		}
		.zeitleiste > li {
			grid-template-columns: 48px minmax(0, 1fr);
			gap: var(--abstand-2);
		}
		.stempel {
			width: 48px;
		}
		.stempel b {
			font-size: 20px;
		}
	}

	/* Erst das Neue */
	.neu-block {
		margin-bottom: var(--abstand-5);
	}
	.woche + .woche {
		margin-top: var(--abstand-4);
	}
	.stapel {
		display: grid;
		gap: var(--abstand-2);
	}
	.kasten {
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		overflow: hidden;
	}

	/* Anschlagbrett: Pinnwand aus Kork, am PC zwei Spalten. */
	.brett {
		columns: 2 280px;
		column-gap: var(--abstand-4);
		padding: var(--abstand-4);
		border: 1px solid #d7c6a6;
		border-radius: var(--radius-gross);
		background-color: #e9dcc3;
		background-image: radial-gradient(rgba(110, 82, 38, 0.12) 1px, transparent 1.4px);
		background-size: 9px 9px;
	}
	/* Nacht (12.12.): Kork im Mondlicht statt hellem Beige. */
	:global([data-modus='dunkel']) .brett {
		border-color: #4a3e2c;
		background-color: #3b3326;
		background-image: radial-gradient(rgba(0, 0, 0, 0.25) 1px, transparent 1.4px);
	}
	.brett > li {
		break-inside: avoid;
		/* Platz für Pinnnadel und Klebestreifen, sonst bricht er in die Nachbarspalte. */
		padding-top: 10px;
		margin: 0 0 var(--abstand-2);
	}
	@container neuigkeiten (max-width: 520px) {
		.brett {
			padding: var(--abstand-3);
		}
	}
</style>
