<script lang="ts">
	import { routeOffen } from '#lib/echt/offen.svelte.ts';
	import { onMount } from 'svelte';
	import { goto, replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { listeMerken } from '#lib/listeMerken.ts';
	import { page } from '$app/state';
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import FilterLade from '#lib/components/FilterLade.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import KuecheReiter from '#lib/components/KuecheReiter.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import FilterZuruecksetzen from '#lib/components/FilterZuruecksetzen.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import RezeptBearbeiten from '#lib/components/rezepte/RezeptBearbeiten.svelte';
	import RezeptImport from '#lib/components/rezepte/RezeptImport.svelte';
	import RezeptKarte from '#lib/components/rezepte/RezeptKarte.svelte';
	import RezepteNav from '#lib/components/rezepte/RezepteNav.svelte';
	import SammlungWahl from '#lib/components/rezepte/SammlungWahl.svelte';
	import { allergene } from '#lib/allergene.ts';
	import { MAHLZEIT_ARTEN, rezeptMenge, type MahlzeitArt, type Rezept } from '#lib/demo/rezepte.ts';
	import {
		darfRezepteAendern,
		rezeptArchivieren,
		rezeptKopieren,
		rezeptMitNamen,
		rezeptVerwendet,
		rezepteImportieren,
		type RezeptEntwurf
	} from '#lib/demo/rezepteAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { herunterladen } from '#lib/herunterladen.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { rezepteAlsDatei, type Erkannt } from '#lib/rezepte/erkennen.ts';
	import { rezepteSuchen } from '#lib/rezepte/suche.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	// Karten gleiten beim Filtern an ihren Platz; bei „weniger Bewegung“ nicht.
	const still =
		typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	const DAUER = still ? 0 : 220;

	/*
	 * Rezeptsammlung (Block E2b, 19.12.2026; Ausbau E2c): eine Sammlung für alle
	 * Lager und Feste, unter „Anmeldungen & Küche“. Karten mit Bild, Filter als
	 * Chips (Mahlzeit, Ernährung) und in der Adresse, damit Links von der
	 * Rezeptseite („Abend“, „vegan“) gefiltert ankommen und Zurück die Auswahl
	 * behält. Höchstens 60 je Seite. Jedes Rezept hat eine eigene Seite.
	 */
	const darf = $derived(darfRezepteAendern());

	// ---------- Filter (aus der Adresse) ----------
	const PRO_SEITE = 60;
	const q = page.url.searchParams;
	const mahlzeitStart = q.get('mahlzeit') ?? '';
	let suche = $state(q.get('suche') ?? '');
	let mahlzeit = $state<'' | MahlzeitArt>(
		(MAHLZEIT_ARTEN as readonly string[]).includes(mahlzeitStart)
			? (mahlzeitStart as MahlzeitArt)
			: ''
	);
	let ernaehrung = $state<'' | 'vegetarisch' | 'vegan'>(
		q.get('ernaehrung') === 'vegan'
			? 'vegan'
			: q.get('ernaehrung') === 'vegetarisch'
				? 'vegetarisch'
				: ''
	);
	let ohne = $state(allergene.some((a) => a.id === q.get('ohne')) ? (q.get('ohne') ?? '') : '');
	let archiv = $state(q.get('archiv') === '1');
	let sortierung = $state<'name' | 'neu' | 'geplant'>('name');
	let seite = $state(0);
	listeMerken(
		() => ({ suche, mahlzeit, ernaehrung, ohne, archiv, sortierung, seite }),
		(s) => ({ suche, mahlzeit, ernaehrung, ohne, archiv, sortierung, seite } = s)
	);

	// Filter in die Adresse schreiben (ohne neuen Verlaufseintrag), damit
	// Zurück von der Rezeptseite die Auswahl behält.
	$effect(() => {
		const teile = [
			['suche', suche.trim()],
			['mahlzeit', mahlzeit],
			['ernaehrung', ernaehrung],
			['ohne', ohne],
			['archiv', archiv ? '1' : '']
		]
			.filter(([, w]) => w)
			.map(([k, w]) => `${k}=${encodeURIComponent(w)}`)
			.join('&');
		if (teile !== page.url.search.replace(/^\?/, ''))
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- Pfad kommt aus resolve(), nur die Abfrage hängt dran
			replaceState(resolve('/leitung/rezepte') + (teile ? `?${teile}` : ''), {});
	});

	const verwendet = $derived(
		Object.fromEntries(demo.rezepte.map((r) => [r.id, rezeptVerwendet(r.id)]))
	);
	const imArchiv = $derived(demo.rezepte.filter((r) => r.archiviert).length);
	const imBereich = $derived(demo.rezepte.filter((r) => !!r.archiviert === archiv));
	const gefunden = $derived.by(() => {
		const liste = imBereich.filter(
			(r) =>
				(!mahlzeit || r.mahlzeiten.includes(mahlzeit)) &&
				(ernaehrung !== 'vegetarisch' || r.vegetarisch) &&
				(ernaehrung !== 'vegan' || r.vegan) &&
				(!ohne || !r.allergene.includes(ohne as Rezept['allergene'][number]))
		);
		const name = (a: Rezept, b: Rezept) => a.name.localeCompare(b.name, 'de');
		liste.sort((a, b) =>
			sortierung === 'neu'
				? b.geaendert.localeCompare(a.geaendert) || name(a, b)
				: sortierung === 'geplant'
					? (verwendet[b.id] ?? 0) - (verwendet[a.id] ?? 0) || name(a, b)
					: name(a, b)
		);
		return rezepteSuchen(liste, suche);
	});
	const treffer = $derived(gefunden.treffer);
	const anzahlJe = (m: MahlzeitArt) => imBereich.filter((r) => r.mahlzeiten.includes(m)).length;
	const ab = $derived(seite * PRO_SEITE);
	const mitName = $derived(treffer.slice(ab, Math.min(ab + PRO_SEITE, gefunden.imNamen)));
	const mitZutat = $derived(treffer.slice(Math.max(ab, gefunden.imNamen), ab + PRO_SEITE));
	// Jeder Filter springt auf Seite 1.
	$effect(() => {
		void [suche, mahlzeit, ernaehrung, ohne, archiv, sortierung];
		seite = 0;
	});
	const gefiltert = $derived(!!(suche.trim() || mahlzeit || ernaehrung || ohne));
	function zuruecksetzen() {
		suche = '';
		mahlzeit = '';
		ernaehrung = '';
		ohne = '';
	}

	// ---------- Neu, bearbeiten, Karten-Menü ----------
	const zeigen = (id: string) => goto(resolve('/leitung/rezepte/[id]', { id }));
	let bearbeitenOffen = $state(false);
	let bearbeiten = $state<Rezept | null>(null);
	function neu() {
		bearbeiten = null;
		bearbeitenOffen = true;
	}
	// Aus der Suche im Leitungsraum: /leitung/rezepte?neu
	onMount(() => {
		if (darf && new URLSearchParams(location.search).has('neu')) neu();
	});
	let sammlungOffen = $state(false);
	let sammlungFuer = $state<Rezept | null>(null);

	function kartenMenue(r: Rezept) {
		if (!darf) return [];
		return [
			{
				text: 'Bearbeiten',
				icon: 'pencil' as const,
				aktion: () => {
					bearbeiten = r;
					bearbeitenOffen = true;
				}
			},
			{
				text: 'Zu Sammlung',
				icon: 'bookmark' as const,
				aktion: () => {
					sammlungFuer = r;
					sammlungOffen = true;
				}
			},
			{
				text: 'Kopie anlegen',
				icon: 'share' as const,
				aktion: () => {
					const k = rezeptKopieren(r.id);
					if (k) melden(`Kopie von „${r.name}“ angelegt.`, { rueckgaengig: k.umkehr });
				}
			},
			{
				text: r.archiviert ? 'Aus dem Archiv holen' : 'Ins Archiv',
				icon: 'history' as const,
				aktion: () => {
					const jetzt = !r.archiviert;
					const u = rezeptArchivieren(r.id, jetzt);
					if (u)
						melden(jetzt ? `„${r.name}“ ist im Archiv.` : `„${r.name}“ ist wieder da.`, {
							rueckgaengig: u
						});
				}
			}
		];
	}

	// ---------- Import und Export ----------
	let importOffen = $state(false);
	let importStart = $state<'text' | 'pdf' | 'datei'>('text');
	function importieren(weg: typeof importStart) {
		importStart = weg;
		importOffen = true;
	}
	let vorschauOffen = $state(false);
	let erkannt = $state<(Erkannt & { an: boolean })[]>([]);
	let pruefIndex = $state(-1);
	let pruefOffen = $state(false);

	function nachErkennen(liste: Erkannt[]) {
		erkannt = liste.map((r) => ({ ...r, an: true }));
		vorschauOffen = true;
	}
	function pruefen(i: number) {
		pruefIndex = i;
		vorschauOffen = false;
		pruefOffen = true;
	}
	function geprueft(e: RezeptEntwurf) {
		const alt = erkannt[pruefIndex];
		if (alt) erkannt[pruefIndex] = { ...e, hinweise: [], an: alt.an };
		vorschauOffen = true;
	}
	const gewaehlt = $derived(erkannt.filter((r) => r.an));
	function uebernehmen() {
		const r = rezepteImportieren(gewaehlt);
		if (!r) return;
		melden(r.ids.length === 1 ? 'Rezept übernommen.' : `${r.ids.length} Rezepte übernommen.`, {
			rueckgaengig: r.umkehr
		});
		if (r.ids.length === 1) void zeigen(r.ids[0]);
	}
	function exportieren() {
		const datei = rezepteAlsDatei(demo.rezepte.filter((r) => !r.archiviert));
		herunterladen(new Blob([datei], { type: 'application/json' }), 'rezepte.json');
	}
	let spaeterOffen = $state(false);
</script>

<svelte:head><title>Rezepte · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel={routeOffen('/leitung/aktionen') ? wortschatz.anmeldungenKueche.name : 'Rezepte'}
	untertitel="Rezepte für alle Lager und Feste: einmal anlegen, überall planen."
>
	{#snippet aktionen()}
		{#if darf}
			<MehrMenue
				bezeichnung="Neues Rezept"
				text="Neues Rezept"
				icon="plus"
				haupt
				eintraege={[
					{ text: 'Selbst eintippen', icon: 'pencil', aktion: neu },
					{ text: 'Aus Text einfügen', icon: 'file-text', aktion: () => importieren('text') },
					{ text: 'Aus PDF lesen', icon: 'paperclip', aktion: () => importieren('pdf') },
					{ text: 'Aus Datei übernehmen', icon: 'upload', aktion: () => importieren('datei') },
					{ text: 'Von Webseite oder Foto', icon: 'camera', aktion: () => (spaeterOffen = true) }
				]}
			/>
			<MehrMenue
				bezeichnung="Rezepte"
				eintraege={[{ text: 'Alle als Datei exportieren', icon: 'download', aktion: exportieren }]}
			/>
		{/if}
	{/snippet}
</SeitenKopf>
<KuecheReiter aktuell="rezepte" />
<RezepteNav aktuell="alle" />

<div class="filter">
	<div class="zeile">
		<FilterLade aktiv={[mahlzeit, ernaehrung, ohne].filter(Boolean).length} karte={false}>
			{#snippet kopf()}
				<label class="suche">
					<Icon name="search" groesse={18} />
					<span class="unsichtbar">Rezepte durchsuchen</span>
					<input type="search" placeholder="Rezept oder Zutat suchen …" bind:value={suche} />
				</label>
			{/snippet}
			<div class="auswahl">
				<Klappwahl
					aria-label="Ohne Allergen"
					wert={ohne}
					icon="triangle-alert"
					an={!!ohne}
					listeMinBreite={220}
					optionen={[
						{ wert: '', text: 'Alle Allergene' },
						...allergene.map((a) => ({ wert: a.id, text: `Ohne ${a.name}` }))
					]}
					onwahl={(w) => (ohne = w)}
				/>
				<Klappwahl
					aria-label="Sortierung"
					wert={sortierung}
					icon="arrow-up-down"
					optionen={[
						{ wert: 'name', text: 'A bis Z' },
						{ wert: 'neu', text: 'Zuletzt geändert' },
						{ wert: 'geplant', text: 'Am öftesten geplant' }
					]}
					onwahl={(w) => (sortierung = w as typeof sortierung)}
				/>
			</div>
			<div class="chips" role="group" aria-label="Mahlzeit und Ernährung">
				<button
					type="button"
					class="filterchip"
					aria-pressed={!mahlzeit}
					onclick={() => (mahlzeit = '')}>Alle</button
				>
				{#each MAHLZEIT_ARTEN.filter((m) => m === mahlzeit || anzahlJe(m)) as m (m)}
					<button
						type="button"
						class="filterchip"
						aria-pressed={mahlzeit === m}
						onclick={() => (mahlzeit = mahlzeit === m ? '' : m)}
						>{m} <span class="zahl">{anzahlJe(m)}</span></button
					>
				{/each}
				<span class="trenner" aria-hidden="true"></span>
				<button
					type="button"
					class="filterchip gruen"
					aria-pressed={ernaehrung === 'vegetarisch'}
					onclick={() => (ernaehrung = ernaehrung === 'vegetarisch' ? '' : 'vegetarisch')}
					>Vegetarisch</button
				>
				<button
					type="button"
					class="filterchip gruen"
					aria-pressed={ernaehrung === 'vegan'}
					onclick={() => (ernaehrung = ernaehrung === 'vegan' ? '' : 'vegan')}>Vegan</button
				>
			</div>
		</FilterLade>
	</div>
</div>

<p class="anzahl" aria-live="polite">
	{#if gefiltert}{treffer.length} von {imBereich.length}{:else}{treffer.length}{/if}
	{archiv ? 'im Archiv' : treffer.length === 1 ? 'Rezept' : 'Rezepte'}
	{#if gefiltert && treffer.length}
		<button type="button" class="archiv-link" onclick={zuruecksetzen}
			><Icon name="x" groesse={16} /> Filter zurücksetzen</button
		>
	{/if}
	{#if imArchiv || archiv}
		<button type="button" class="archiv-link" onclick={() => (archiv = !archiv)}
			><Icon name="history" groesse={16} />
			{archiv ? 'Zurück zur Sammlung' : `Archiv (${imArchiv})`}</button
		>
	{/if}
</p>

{#if treffer.length === 0}
	<Leer
		bild="wegweiser"
		titel={gefiltert ? 'Kein Rezept passt' : archiv ? 'Das Archiv ist leer' : 'Noch keine Rezepte'}
		text={gefiltert
			? 'Andere Suche oder weniger Filter probieren.'
			: archiv
				? 'Rezepte, die gerade niemand braucht, kommen hierher.'
				: 'Leg das erste an oder importiere Rezepte aus Text, PDF oder Datei.'}
	>
		{#snippet aktion()}
			{#if gefiltert}<FilterZuruecksetzen onclick={zuruecksetzen} />{/if}
		{/snippet}
	</Leer>
{:else}
	{#snippet karten(liste: Rezept[])}
		<ul class="rezepte">
			{#each liste as r (r.id)}
				<li animate:flip={{ duration: DAUER }} in:fade={{ duration: DAUER }}>
					<RezeptKarte rezept={r} geplant={verwendet[r.id] ?? 0} aktionen={kartenMenue(r)} />
				</li>
			{/each}
		</ul>
	{/snippet}
	{#if mitName.length}{@render karten(mitName)}{/if}
	{#if mitZutat.length}
		<h2 class="zwischen">Mit „{suche.trim()}“ in den Zutaten</h2>
		{@render karten(mitZutat)}
	{/if}
	{#if treffer.length > PRO_SEITE}
		<Blaettern
			{seite}
			proSeite={PRO_SEITE}
			gesamt={treffer.length}
			was="Rezepte"
			onseite={(s) => (seite = s)}
		/>
	{/if}
{/if}

{#if darf}
	<RezeptBearbeiten
		bind:offen={bearbeitenOffen}
		rezept={bearbeiten}
		ongespeichert={(id) => {
			if (!bearbeiten) void zeigen(id);
		}}
	/>
	<SammlungWahl bind:offen={sammlungOffen} rezept={sammlungFuer} />

	<Bestaetigung
		bind:offen={spaeterOffen}
		groesse="klein"
		icon="camera"
		titel="Kommt später"
		abbrechen={false}
		bestaetigenText="Verstanden"
		onbestaetigen={() => {}}
	>
		<p>
			Rezepte von einer Webseite holen oder ein Foto eines Kochbuchs lesen kann die App noch nicht.
			Bis dahin: Text von der Seite kopieren und „Aus Text einfügen“ wählen.
		</p>
	</Bestaetigung>

	<RezeptImport bind:offen={importOffen} start={importStart} onerkannt={nachErkennen} />

	<Bestaetigung
		bind:offen={vorschauOffen}
		groesse="mittel"
		icon="list-checks"
		titel={erkannt.length === 1 ? 'Erkanntes Rezept' : `${erkannt.length} erkannte Rezepte`}
		erklaerung="Bitte prüfen: Die Erkennung kann sich bei Mengen und Allergenen irren."
		bestaetigenText={gewaehlt.length === 1 ? 'Übernehmen' : `${gewaehlt.length} übernehmen`}
		pruefen={() => gewaehlt.length > 0}
		onbestaetigen={uebernehmen}
	>
		<ul class="vorschau">
			{#each erkannt as r, i (i)}
				{@const doppelt = rezeptMitNamen(r.name)}
				<li class={{ aus: !r.an }}>
					<label class="haken">
						<input type="checkbox" bind:checked={r.an} />
						<span class="unsichtbar">Übernehmen: {r.name}</span>
					</label>
					<span class="v-text">
						<b>{r.name}</b>
						<span class="leise">
							{r.zutaten.length}
							{r.zutaten.length === 1 ? 'Zutat' : 'Zutaten'} · {r.zubereitung.length}
							{r.zubereitung.length === 1 ? 'Schritt' : 'Schritte'} · Vorlage für {r.portionen}
							{r.portionen === 1 ? 'Person' : 'Personen'}
						</span>
						{#if r.zutaten.length}
							<span class="leise klein"
								>{r.zutaten
									.slice(0, 4)
									.map((z) => `${rezeptMenge(z.menge * r.portionen, z.einheit)} ${z.name}`)
									.join(', ')}{r.zutaten.length > 4 ? ' …' : ''}</span
							>
						{/if}
						<span class="marken">
							{#if doppelt}<span class="chip warn">Gibt es schon</span>{/if}
							{#if r.hinweise.length}<span class="chip warn"
									><Icon name="triangle-alert" groesse={14} />
									{r.hinweise.length}
									{r.hinweise.length === 1 ? 'Hinweis' : 'Hinweise'}</span
								>{/if}
						</span>
					</span>
					<button type="button" class="knopf-klein" onclick={() => pruefen(i)}
						><Icon name="pencil" groesse={16} /> Prüfen</button
					>
				</li>
			{/each}
		</ul>
	</Bestaetigung>

	<RezeptBearbeiten
		bind:offen={pruefOffen}
		rezept={null}
		vorlage={erkannt[pruefIndex]}
		hinweise={erkannt[pruefIndex]?.hinweise ?? []}
		onentwurf={geprueft}
		onschliessen={() => (vorschauOffen = true)}
	/>
{/if}

<style>
	/* Filterleiste: Suche, Auswahl und Chips in einem ruhigen Rahmen. */
	.filter {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		margin-bottom: var(--abstand-2);
		padding: var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		box-shadow: 0 8px 24px -20px rgba(11, 40, 42, 0.4);
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 46px;
		padding: 0 var(--abstand-3);
		border-radius: var(--radius-mittel);
		border: 1px solid transparent;
		background: color-mix(in srgb, var(--text) 4%, var(--flaeche));
		color: var(--text-leise);
		transition:
			border-color 0.18s ease,
			box-shadow 0.18s ease,
			background-color 0.18s ease;
	}
	.suche:focus-within {
		border-color: var(--akzent);
		background: var(--flaeche);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--akzent) 20%, transparent);
	}
	.filter .chips {
		flex: 1 1 100%;
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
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
		gap: var(--abstand-2);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.anzahl {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		margin: 0 0 var(--abstand-2);
		color: var(--text-leise);
		font-weight: 700;
	}
	.archiv-link {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 40px;
		padding: 0 10px;
		border: 0;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.archiv-link:hover {
		background: color-mix(in srgb, var(--akzent) 8%, transparent);
	}
	.zwischen {
		margin: var(--abstand-5) 0 var(--abstand-3);
		font-size: 1.05rem;
	}
	.rezepte {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
		gap: var(--abstand-3);
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.zeile .suche {
		flex: 1 1 280px;
	}
	/* Am Handy steht der Filterknopf daneben. */
	@media (max-width: 719px) {
		.zeile .suche {
			flex-basis: 150px;
		}
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
	}
	.filterchip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 36px;
		padding: 0 13px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.18s ease,
			border-color 0.18s ease,
			color 0.18s ease;
	}
	.filterchip:hover {
		border-color: var(--akzent);
	}
	.filterchip[aria-pressed='true'] {
		border-color: var(--akzent);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.filterchip.gruen[aria-pressed='true'] {
		border-color: var(--erfolg);
		background: color-mix(in srgb, var(--erfolg) 18%, var(--flaeche));
		color: var(--text);
	}
	.filterchip .zahl {
		font-size: var(--text-etikett);
		opacity: 0.75;
	}
	.trenner {
		width: 1px;
		height: 24px;
		margin: 0 4px;
		background: var(--farbe-linie);
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 1px 9px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 7%, transparent);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.chip.warn {
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
	}
	.vorschau {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 6px;
	}
	.vorschau li {
		display: grid;
		grid-template-columns: 44px minmax(0, 1fr) auto;
		align-items: center;
		gap: 6px;
		padding: 8px 8px 8px 0;
		border-bottom: 1px solid var(--farbe-linie);
	}
	.vorschau li.aus .v-text {
		opacity: 0.55;
	}
	.haken {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		cursor: pointer;
	}
	.haken input {
		width: 20px;
		height: 20px;
		accent-color: var(--akzent);
	}
	.v-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.klein {
		font-size: var(--text-klein);
	}
	.knopf-klein {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 12px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
	}
	.knopf-klein:hover {
		border-color: var(--akzent);
	}
	@media (max-width: 479px) {
		.vorschau li {
			grid-template-columns: 44px minmax(0, 1fr);
		}
		.vorschau .knopf-klein {
			grid-column: 2;
			justify-self: start;
		}
	}
</style>
