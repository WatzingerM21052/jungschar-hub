<script lang="ts">
	import { kartenbilder } from '#lib/darstellung/kartenbilder.svelte.ts';
	import IdeenBild from '#lib/components/IdeenBild.svelte';
	import FilterZuruecksetzen from '#lib/components/FilterZuruecksetzen.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { listeMerken } from '#lib/listeMerken.ts';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import FilterLade from '#lib/components/FilterLade.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import IdeenReiter from '#lib/components/IdeenReiter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import SpielgeschichteFormular from '#lib/components/spielgeschichten/SpielgeschichteFormular.svelte';
	import SpielgeschichteMenue from '#lib/components/spielgeschichten/SpielgeschichteMenue.svelte';
	import GemerktFilter from '#lib/components/GemerktFilter.svelte';
	import MerkKnopf from '#lib/components/spiele/MerkKnopf.svelte';
	import { ideeGemerkt, ideenGemerktAnzahl } from '#lib/spiele/merkliste.svelte.ts';
	import {
		ANLAESSE,
		ORT_TEXT,
		ZEITRAUM_TEXT,
		anlassText,
		zeitraumVon,
		type Ort,
		type Zeitraum
	} from '#lib/demo/gruppenstunden.ts';
	import {
		SG_ART_ICON,
		SG_ART_TEXT,
		filterSpielgeschichten,
		sortiereSpielgeschichten,
		type Spielgeschichte,
		type SpielgeschichteArt
	} from '#lib/demo/spielgeschichten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Spielgeschichten und Geländespiele (Block B, 13.12.): Rollen, Stationen
	 * und Posten, gleiche Bedienung wie die Gruppenstunden. „Leitende“ zeigt
	 * nur, was mit so vielen Leuten geht.
	 */
	const leitung = $derived(demo.rolle === 'leitung');
	let neuOffen = $state(false);

	let suche = $state('');
	let art = $state<SpielgeschichteArt | 'alle'>('alle');
	let wann = $state('alle');
	let ort = $state<Ort | 'alle'>('alle');
	let alter = $state<number | null>(null);
	let leitende = $state<number | null>(null);
	/* Block C: Gemerktes am Gerät, wie in der Spielesammlung. */
	let nurGemerkt = $state(false);
	const gemerktZahl = $derived(ideenGemerktAnzahl('spielgeschichte'));

	type Sortierung = 'jahr' | 'name' | 'dauer' | 'leitung';
	let sortierung = $state<Sortierung>('jahr');
	let absteigend = $state(false);
	const SORTIERUNG: { wert: Sortierung; text: string; auf: string; ab: string }[] = [
		{ wert: 'jahr', text: 'Im Jahreslauf', auf: 'Herbst bis Sommer', ab: 'Sommer bis Herbst' },
		{ wert: 'name', text: 'Name', auf: 'A bis Z', ab: 'Z bis A' },
		{ wert: 'dauer', text: 'Dauer', auf: 'Kürzeste zuerst', ab: 'Längste zuerst' },
		{ wert: 'leitung', text: 'Leitende', auf: 'Wenigste zuerst', ab: 'Meiste zuerst' }
	];
	const sortAktiv = $derived(SORTIERUNG.find((x) => x.wert === sortierung) ?? SORTIERUNG[0]);
	const sortText = $derived(
		sortierung === 'jahr' && !absteigend
			? 'Sortieren'
			: `${sortAktiv.text}: ${absteigend ? sortAktiv.ab : sortAktiv.auf}`
	);
	function sortieren(liste: Spielgeschichte[]): Spielgeschichte[] {
		const jahr = sortiereSpielgeschichten(liste);
		const nachName = (a: Spielgeschichte, b: Spielgeschichte) =>
			a.titel.localeCompare(b.titel, 'de');
		const s =
			sortierung === 'jahr'
				? jahr
				: [...jahr].sort((a, b) =>
						sortierung === 'name'
							? nachName(a, b)
							: (sortierung === 'dauer' ? a.dauer - b.dauer : a.leitung - b.leitung) ||
								nachName(a, b)
					);
		return absteigend ? s.reverse() : s;
	}

	const zahl = (x: number | null) => (typeof x === 'number' && x > 0 ? x : null);
	const treffer = $derived(
		sortieren(
			filterSpielgeschichten(demo.spielgeschichten, {
				suche,
				art,
				wann,
				ort,
				alter: zahl(alter),
				leitung: zahl(leitende)
			}).filter((g) => !nurGemerkt || ideeGemerkt('spielgeschichte', g.id))
		)
	);
	const gefiltert = $derived(
		suche.trim() !== '' ||
			art !== 'alle' ||
			wann !== 'alle' ||
			ort !== 'alle' ||
			!!alter ||
			!!leitende
	);
	function zuruecksetzen() {
		suche = '';
		art = 'alle';
		wann = 'alle';
		ort = 'alle';
		alter = null;
		leitende = null;
	}

	/* Wann wie bei den Gruppenstunden: Zeitraum, darunter seine Anlässe; leere gesperrt. */
	const wannOptionen = $derived.by(() => {
		const da = new Set<string>(demo.spielgeschichten.map((g) => g.anlass));
		const raeume = Object.keys(ZEITRAUM_TEXT) as Zeitraum[];
		const gesperrt = (w: string, leer: boolean) => ({
			aus: w !== wann && leer,
			grund: 'noch nichts'
		});
		return [
			{ wert: 'alle', text: 'Ganzes Jahr' },
			...raeume.flatMap((z) => {
				const gruppe = ZEITRAUM_TEXT[z];
				const leer = !demo.spielgeschichten.some((g) => zeitraumVon(g.anlass) === z);
				const zeitraum = {
					wert: `zeit:${z}`,
					text: z === 'ganzjaehrig' ? 'Jederzeit' : `Alles in ${gruppe}`,
					gruppe,
					...gesperrt(`zeit:${z}`, leer)
				};
				if (z === 'ganzjaehrig') return [zeitraum];
				return [
					zeitraum,
					...ANLAESSE.filter((a) => a.zeitraum === z).map((a) => ({
						wert: `anlass:${a.id}`,
						text: a.text,
						gruppe,
						...gesperrt(`anlass:${a.id}`, !da.has(a.id))
					}))
				];
			})
		];
	});

	const PRO_SEITE = 24;
	let seite = $state(0);
	listeMerken(
		() => ({ suche, art, wann, ort, alter, leitende, nurGemerkt, sortierung, absteigend, seite }),
		(s) =>
			({ suche, art, wann, ort, alter, leitende, nurGemerkt, sortierung, absteigend, seite } = s)
	);
	/** Zahl am Filterknopf (Handy); die Suche sieht man ja. */
	const aktiveFilter = $derived(
		[art !== 'alle', wann !== 'alle', ort !== 'alle', alter, leitende].filter(Boolean).length
	);
	const seiteJetzt = $derived(
		Math.min(seite, Math.max(0, Math.ceil(treffer.length / PRO_SEITE) - 1))
	);
	const sichtbar = $derived(treffer.slice(seiteJetzt * PRO_SEITE, (seiteJetzt + 1) * PRO_SEITE));
	$effect(() => {
		void suche;
		void art;
		void wann;
		void ort;
		void alter;
		void leitende;
		void nurGemerkt;
		void sortierung;
		void absteigend;
		seite = 0;
	});
</script>

<svelte:head><title>Spielgeschichten · Jungschar-Hub</title></svelte:head>

<IdeenReiter aktuell="spielgeschichten" />
<SeitenKopf
	titel="Spielgeschichten"
	untertitel="Spielgeschichten mit Rollen und Stationen, Geländespiele mit Posten, auch für die Nacht."
>
	{#snippet aktionen()}
		{#if leitung}
			<Knopf variante="haupt" onclick={() => (neuOffen = true)}
				><Icon name="plus" groesse={18} /> Geschichte anlegen</Knopf
			>
		{/if}
	{/snippet}
</SeitenKopf>
{#if leitung}
	<!-- Nach dem Anlegen gleich zur neuen Geschichte: in der sortierten Liste
	     könnte sie sonst auf einer späteren Seite stehen. -->
	<SpielgeschichteFormular
		bind:offen={neuOffen}
		ongespeichert={(id) => goto(resolve('/spielgeschichten/[id]', { id }))}
	/>
{/if}

<div class="filter">
	<FilterLade aktiv={aktiveFilter}>
		{#snippet kopf()}
			<label class="suche">
				<Icon name="search" groesse={18} />
				<span class="unsichtbar">Spielgeschichten durchsuchen</span>
				<input
					type="search"
					placeholder="Geschichte, Thema oder Rolle suchen …"
					bind:value={suche}
				/>
			</label>
		{/snippet}
		<div class="auswahl">
			<div class="wahl">
				<span aria-hidden="true">Art</span>
				<Klappwahl
					aria-label="Art"
					wert={art}
					an={art !== 'alle'}
					optionen={[
						{ wert: 'alle', text: 'Alles' },
						...Object.entries(SG_ART_TEXT).map(([wert, text]) => ({ wert, text }))
					]}
					onwahl={(w) => (art = w as typeof art)}
				/>
			</div>
			<div class="wahl">
				<span aria-hidden="true">Wann</span>
				<Klappwahl
					aria-label="Wann im Jahr"
					wert={wann}
					icon="calendar-days"
					an={wann !== 'alle'}
					optionen={wannOptionen}
					listeMinBreite={280}
					onwahl={(w) => (wann = w)}
				/>
			</div>
			<div class="wahl">
				<span aria-hidden="true">Wo</span>
				<Klappwahl
					aria-label="Wo"
					wert={ort}
					an={ort !== 'alle'}
					optionen={[
						{ wert: 'alle', text: 'Egal' },
						{ wert: 'drinnen', text: ORT_TEXT.drinnen },
						{ wert: 'draussen', text: ORT_TEXT.draussen }
					]}
					onwahl={(w) => (ort = w as typeof ort)}
				/>
			</div>
			<label class="zahl">
				<span>Alter</span>
				<input
					type="number"
					inputmode="numeric"
					min="3"
					max="99"
					placeholder="egal"
					bind:value={alter}
				/>
			</label>
			<label class="zahl">
				<span>Leitende</span>
				<input
					type="number"
					inputmode="numeric"
					min="1"
					max="30"
					placeholder="egal"
					title="So viele Leitende habt ihr: zeigt nur, was damit geht"
					bind:value={leitende}
				/>
			</label>
			<MehrMenue
				filter
				bezeichnung="Sortieren"
				text={sortText}
				icon="arrow-up-down"
				eintraege={[]}
				abschnitte={[
					{
						abschnitt: 'Sortieren nach',
						wahl: SORTIERUNG.map((x) => ({
							text: x.text,
							gewaehlt: x.wert === sortierung,
							aktion: () => (sortierung = x.wert)
						}))
					},
					{
						abschnitt: 'Reihenfolge',
						wahl: [
							{ text: sortAktiv.auf, gewaehlt: !absteigend, aktion: () => (absteigend = false) },
							{ text: sortAktiv.ab, gewaehlt: absteigend, aktion: () => (absteigend = true) }
						]
					}
				]}
			/>
		</div>
	</FilterLade>
</div>

<div class="anzahl-zeile">
	<p class="anzahl" role="status">
		{treffer.length}
		{treffer.length === 1 ? 'Geschichte' : 'Geschichten'}
		{#if gefiltert && treffer.length}<FilterZuruecksetzen onclick={zuruecksetzen} />{/if}
	</p>
	<GemerktFilter bind:an={nurGemerkt} zahl={gemerktZahl} />
</div>

{#if treffer.length === 0 && nurGemerkt && gemerktZahl === 0}
	<Leer
		titel="Noch nichts gemerkt"
		text="Tipp bei einer Geschichte auf das Lesezeichen, dann findest du sie hier wieder."
	>
		{#snippet aktion()}<FilterZuruecksetzen
				text="Alle zeigen"
				onclick={() => (nurGemerkt = false)}
			/>{/snippet}
	</Leer>
{:else if treffer.length === 0}
	<Leer
		bild="lichtung"
		titel="Nichts gefunden"
		text="Probier einen anderen Suchbegriff oder weniger Filter."
	>
		{#snippet aktion()}<FilterZuruecksetzen onclick={zuruecksetzen} />{/snippet}
	</Leer>
{:else}
	<ul class="karten">
		{#each sichtbar as g (g.id)}
			<li class="karte" data-art={g.art}>
				{#if kartenbilder()}<IdeenBild idee={g} />{/if}
				<span class="band" aria-hidden="true">
					<Icon name={SG_ART_ICON[g.art]} groesse={18} />
					{SG_ART_TEXT[g.art]} · {anlassText(g.anlass)}
				</span>
				<div class="kopf">
					<h2><a href={resolve('/spielgeschichten/[id]', { id: g.id })}>{g.titel}</a></h2>
					<MerkKnopf id={g.id} titel={g.titel} art="spielgeschichte" />
					{#if leitung}<SpielgeschichteMenue spielgeschichte={g} />{/if}
				</div>
				<p class="kurz">{g.kurz}</p>
				<ul class="eckdaten" aria-label="Eckdaten">
					<li><Icon name="smile" groesse={16} />{g.alterVon}–{g.alterBis} J.</li>
					<li><Icon name="clock" groesse={16} />{g.dauer} Min</li>
					<li><Icon name="user" groesse={16} />ab {g.leitung} Leitende</li>
					<li><Icon name="map-pin" groesse={16} />{ORT_TEXT[g.ort]}</li>
					{#if g.abends}<li><Icon name="moon" groesse={16} />Nachts</li>{/if}
				</ul>
			</li>
		{/each}
	</ul>
	{#if treffer.length > PRO_SEITE}
		<Blaettern
			seite={seiteJetzt}
			proSeite={PRO_SEITE}
			gesamt={treffer.length}
			was="Spielgeschichten"
			onseite={(s) => (seite = s)}
		/>
	{/if}
{/if}

<style>
	.filter {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding-bottom: var(--abstand-2);
		max-width: 1180px;
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 48px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-pille);
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text-leise);
	}
	.suche:focus-within {
		border-color: var(--akzent);
		outline: 2px solid color-mix(in srgb, var(--akzent) 25%, transparent);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		min-height: 46px;
		border: 0;
		background: transparent;
		font: inherit;
		color: var(--text);
	}
	.suche input:focus {
		outline: none;
	}
	.auswahl {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2) var(--abstand-4);
	}
	.wahl,
	.zahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--text-leise);
	}
	.zahl input {
		width: 5.5em;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-weight: 700;
		text-align: center;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.anzahl-zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		margin-bottom: var(--abstand-2);
	}
	.anzahl {
		margin: var(--abstand-2) 0 var(--abstand-3);
		color: var(--text-leise);
		font-size: var(--text-klein);
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
	}
	.karten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
		grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
		max-width: 1180px;
	}
	.karte {
		--ton: var(--akzent);
		--ton-flaeche: var(--akzent-hell);
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: 0 var(--abstand-4) var(--abstand-4);
		border-radius: var(--radius-gross);
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
	}
	/* Kein overflow: hidden (User 13.12.): sonst schneidet die Karte das ⋯-Menü ab.
	   Die offene Karte liegt über den Nachbarn, damit das Menü darüber aufklappt. */
	.karte:focus-within {
		z-index: 2;
	}
	.karte[data-art='posten'] {
		--ton: var(--erfolg);
		--ton-flaeche: color-mix(in srgb, var(--erfolg) 14%, var(--flaeche));
	}
	.karte:hover,
	.karte:focus-within {
		border-color: var(--ton);
	}
	.band {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0 calc(-1 * var(--abstand-4));
		padding: var(--abstand-2) var(--abstand-4);
		border-radius: calc(var(--radius-gross) - 1px) calc(var(--radius-gross) - 1px) 0 0;
		background: var(--ton-flaeche);
		/* Kontrast-Scan 14.12.: reiner Ton war hell bei Bento/Klar zu schwach (4,2:1). */
		color: color-mix(in srgb, var(--ton) 78%, var(--text));
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.kopf {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	/* Block C: Titel nimmt den Platz, Lesezeichen und ⋯ rücken zusammen nach rechts. */
	.kopf h2 {
		flex: 1;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.2;
	}
	/* Die ganze Karte öffnet die Detailseite (Link im Titel, Fläche per ::after). */
	h2 a {
		color: var(--text);
		text-decoration: none;
	}
	h2 a::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.kopf :global(.mehr-menue),
	.kopf :global(button) {
		position: relative;
		z-index: 1;
	}
	.kurz {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.eckdaten {
		list-style: none;
		margin: auto 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-3);
		font-size: var(--text-klein);
	}
	.eckdaten li {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.eckdaten :global(svg) {
		color: var(--ton);
	}
</style>
