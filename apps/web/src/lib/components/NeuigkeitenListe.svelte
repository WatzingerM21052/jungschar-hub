<script lang="ts" module>
	export type NeuigkeitenFilter = 'alle' | 'infos' | 'aktionen' | 'alben';
	export const NEUIGKEITEN_FILTER: readonly NeuigkeitenFilter[] = [
		'alle',
		'infos',
		'aktionen',
		'alben'
	];
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import FilterChips from '#lib/components/FilterChips.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { infoImArchiv } from '#lib/demo/archiv.svelte.ts';
	import { sichtbareGruppen } from '#lib/demo/auswahl.svelte.ts';
	import { familie } from '#lib/demo/familie.svelte.ts';
	import { gruppenMarke } from '#lib/demo/gruppenNamen.svelte.ts';
	import { meineNeuigkeiten } from '#lib/demo/neuigkeitenJetzt.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo, demoJetzt, infoGelesen, infoIstGelesen } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { relativeZeit } from '#lib/meldungen.ts';
	import {
		NEUIGKEIT_TAGE,
		neuigkeitArtText,
		neuigkeitIcon,
		type Neuigkeit
	} from '#lib/neuigkeiten.ts';
	import type { GruppenInfo } from '#lib/demo/infos.ts';

	/*
	 * Neuigkeiten und Infos in einer Liste (Paket 3, Vorschlag 30.11.):
	 * Filter „Alle · Infos der Leitung · Aktionen · Alben“. Eingebunden in
	 * `/neuigkeiten` (gemeinsamer Bereich) und `/mehr/infos` (Familienbereich,
	 * Filter „Infos“ vorgewählt, ohne Umleitung: so bleiben Doppelrolle,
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
	const jetzt = demoJetzt();
	const eltern = $derived(demo.rolle === 'eltern');
	const leitung = $derived(demo.rolle === 'leitung');
	// Paket 4 (30.11.): Die Leitung sieht die Infos an ihre Gruppen, ohne „Neu“-Marke.
	const mitInfos = $derived(eltern || leitung);
	const neuigkeiten = $derived(meineNeuigkeiten(heute));
	const gruppen = $derived(
		leitung ? sichtbareGruppen().map((g) => g.id) : familie.kinder.flatMap((k) => k.gruppen)
	);
	const infos = $derived(
		mitInfos
			? demo.infos
					.filter((i) => gruppen.includes(i.gruppe) && !infoImArchiv(i.zeit))
					.sort((a, b) => b.zeit.localeCompare(a.zeit))
			: []
	);

	// Ohne Infos (Jugendliche) gibt es den Filter nicht; ein vorgewählter fällt auf „Alle“.
	const wirksam = $derived<NeuigkeitenFilter>(filter === 'infos' && !mitInfos ? 'alle' : filter);
	const optionen = $derived([
		{ id: 'alle' as const, label: 'Alle' },
		...(mitInfos ? [{ id: 'infos' as const, label: 'Infos der Leitung' }] : []),
		{ id: 'aktionen' as const, label: 'Aktionen' },
		{ id: 'alben' as const, label: 'Alben' }
	] satisfies { id: NeuigkeitenFilter; label: string }[]);
	function waehlen(f: NeuigkeitenFilter) {
		if (f === filter) return;
		filter = f;
		onfilter?.(f);
	}

	type Zeile = { art: 'info'; info: GruppenInfo; zeit: string } | { art: 'link'; n: Neuigkeit };
	const infoVon = (n: Neuigkeit) =>
		n.art === 'info' ? demo.infos.find((i) => `info:${i.id}` === n.id) : undefined;
	const zeilen = $derived.by((): Zeile[] => {
		if (wirksam === 'infos') return infos.map((info) => ({ art: 'info', info, zeit: info.zeit }));
		const art = wirksam === 'aktionen' ? 'aktion' : wirksam === 'alben' ? 'album' : null;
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
				? 'Was an eure Gruppen gegangen ist, von allen Leiter*innen.'
				: 'Nachrichten der Leitung an die Gruppen eurer Kinder.'
			: `Was in den letzten ${NEUIGKEIT_TAGE} Tagen dazugekommen ist.`
	);
	const leer = $derived(
		wirksam === 'infos'
			? { titel: 'Keine Infos', text: 'Sobald die Leitung etwas schickt, steht es hier.' }
			: wirksam === 'aktionen'
				? { titel: 'Keine neuen Aktionen', text: 'Neue Aktionen zum Anmelden stehen dann hier.' }
				: wirksam === 'alben'
					? { titel: 'Keine neuen Alben', text: 'Neue Fotoalben stehen dann hier.' }
					: {
							titel: 'Gerade gibt es nichts Neues.',
							text: 'Neue Infos, Aktionen und Alben stehen dann hier.'
						}
	);

	const datum = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'short'
	});

	// „#<id>“ (aus „Bitte erledigen“, Glocke, Startseite) öffnet die Info direkt.
	let offen = $state<string | null>(null);
	let gesprungen: string | null = null;
	$effect(() => {
		const id = decodeURIComponent(location.hash.slice(1));
		const stelle = zeilen.findIndex((z) => z.art === 'info' && z.info.id === id);
		if (id && stelle >= 0) {
			offen = id;
			// Die Info kann auf einer späteren Seite liegen (nur beim ersten Mal hinspringen).
			if (gesprungen !== id) {
				gesprungen = id;
				seite = Math.floor(stelle / PRO_SEITE);
			}
			if (eltern) infoGelesen(id);
			tick().then(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
		}
	});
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

{#if zeilen.length === 0}
	<Leer bild="lichtung" titel={leer.titel} text={leer.text} />
{:else}
	<ul class="liste">
		{#each sichtbar as z (z.art === 'info' ? `info:${z.info.id}` : z.n.id)}
			<li>
				{#if z.art === 'info'}
					{@const info = z.info}
					<details
						id={info.id}
						open={offen === info.id}
						ontoggle={(e) => {
							if (eltern && (e.currentTarget as HTMLDetailsElement).open) infoGelesen(info.id);
						}}
					>
						<summary class="eintrag">
							<span class="art info" aria-hidden="true"
								><Icon name={neuigkeitIcon.info} groesse={22} /></span
							>
							<span class="text">
								<strong>{info.betreff}</strong>
								<span class="meta"
									>{gruppenMarke(info.gruppe)} · {datum.format(new Date(info.zeit))} · von {info.von}
									{#if eltern && !infoIstGelesen(info.id)}<span class="neu">Neu</span>{/if}</span
								>
							</span>
							<span class="pfeil klapp" aria-hidden="true"
								><Icon name="chevron-down" groesse={18} /></span
							>
						</summary>
						<p class="info-text">{info.text}</p>
					</details>
				{:else}
					{@const n = z.n}
					<a class="eintrag" href={resolve(n.pfad as '/')}>
						<span class="art {n.art}" aria-hidden="true"
							><Icon name={neuigkeitIcon[n.art]} groesse={22} /></span
						>
						<span class="text">
							<strong>{n.titel}</strong>
							<span>{n.unter}</span>
							<span class="meta">{neuigkeitArtText[n.art]} · {relativeZeit(n.zeit, jetzt)}</span>
						</span>
						<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse={18} /></span>
					</a>
				{/if}
			</li>
		{/each}
	</ul>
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
{/if}

<style>
	.blaettern {
		margin-top: var(--abstand-4);
	}
	.filter {
		max-width: 760px;
		margin-bottom: var(--abstand-3);
	}
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		max-width: 760px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		overflow: hidden;
	}
	.liste li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	details {
		scroll-margin-top: 80px;
	}
	summary {
		list-style: none;
		cursor: pointer;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.eintrag {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 64px;
		padding: var(--abstand-3) var(--abstand-4);
		color: var(--text);
		text-decoration: none;
	}
	.eintrag:hover,
	.eintrag:focus-visible {
		background: var(--farbe-petrol-50);
	}
	.eintrag:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: -3px;
	}
	.art {
		width: 44px;
		height: 44px;
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--navigation);
	}
	.art.aktion {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	.art.album {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
		overflow-wrap: anywhere;
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.text .meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-2);
	}
	.text .neu {
		font-size: var(--text-etikett);
		font-weight: 700;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--hinweis);
		color: var(--farbe-tinte);
	}
	.pfeil {
		flex-shrink: 0;
		display: flex;
		color: var(--akzent);
	}
	.klapp {
		transition: transform 0.15s ease;
	}
	details[open] .klapp {
		transform: rotate(180deg);
	}
	.info-text {
		margin: 0;
		padding: 0 var(--abstand-4) var(--abstand-4) calc(var(--abstand-4) + 44px + var(--abstand-3));
		line-height: 1.55;
	}
	@media (max-width: 599px) {
		.info-text {
			padding-left: var(--abstand-4);
		}
	}
</style>
