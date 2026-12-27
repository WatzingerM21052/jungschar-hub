<script lang="ts">
	import { onMount } from 'svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import { albumImArchiv } from '#lib/demo/archiv.svelte.ts';
	import { asset, resolve } from '$app/paths';
	import { SICHT_ICON } from '#lib/components/galerie/sichtbarkeit.ts';
	import { naechsteAktion } from '#lib/demo/aktionen.ts';
	import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { albumBild, bildSrc } from '#lib/bilder.ts';
	import AlbumMenue from '#lib/components/galerie/AlbumMenue.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { sichtbarkeitKurz, type Album } from '#lib/demo/galerie.ts';
	import { galerieErreichbar, galerieLaden } from '#lib/echt/galerie.svelte.ts';
	import { alben as alleAlben, galerieLeitung } from '#lib/galerie.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import AlbumFormular from '#lib/components/galerie/AlbumFormular.svelte';
	import GalerieFehlt from '#lib/components/galerie/GalerieFehlt.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import Icon from '#lib/components/Icon.svelte';

	// Welche Alben das Konto sieht, steht in `alben()`; die Leitung sieht alle.
	const leitung = $derived(galerieLeitung());
	const erlaubt = $derived(alleAlben());
	// Archiv (28.11.): Alben, die älter als ein Jahr sind, stehen auf der Seite „Archiv“.
	const alben = $derived((erlaubt ?? []).filter((a) => !albumImArchiv(a)));
	onMount(() => {
		if (geraet.echt) void galerieLaden();
	});
	let neuOffen = $state(false);

	/*
	 * Paket 4 (Designplan 29.11.): Alben nach Jahr, neueste zuerst. Das Jahr
	 * steht im Datum des Albums („4. Oktober 2026“, „Juli 2026“).
	 */
	const jahrVon = (a: Album) => a.datum.match(/\d{4}/)?.[0] ?? a.veroeffentlicht.slice(0, 4);
	const jahre = $derived(
		[...new Set(alben.map(jahrVon))]
			.sort((x, y) => y.localeCompare(x))
			.map((jahr) => ({ jahr, alben: alben.filter((a) => jahrVon(a) === jahr) }))
	);
	/*
	 * Jahresleiste (User 30.11.): die drei neuesten Jahre als Knöpfe, ältere
	 * über eine Auswahl, damit die Leiste nicht mit jedem Jahr länger wird.
	 */
	let gewaehlt = $state<string | null>(null);
	const jahr = $derived(
		jahre.some((j) => j.jahr === gewaehlt) ? (gewaehlt as string) : (jahre[0]?.jahr ?? '')
	);
	const knoepfe = $derived(jahre.slice(0, 3));
	const aeltere = $derived(jahre.slice(3));
	const imJahr = $derived(jahre.find((j) => j.jahr === jahr)?.alben ?? []);
	// Steht nur ein Album da, wartet daneben ein Platz für die nächste Aktion.
	const naechste = $derived(
		naechsteAktion(
			alleAktionen().filter((x) => !alben.some((a) => a.aktion === x.id)),
			demoStichtag(tagSchluessel(new Date()))
		)
	);
	const legende = `Das Symbol am Album zeigt, wer es sieht: Schloss für ${sichtbarkeitKurz('teilnehmende')}, Gruppe für ${sichtbarkeitKurz('jungschar')}${geraet.echt ? '' : `, Kompass für „${sichtbarkeitKurz('oeffentlich')}“`}.`;
	// Freigabe und Widerruf je Foto gibt es am Server erst mit den Fotos.
	const schutz = geraet.echt
		? 'Die Leitung legt bei jedem Album fest, wer es sehen darf. Fotos kommen später dazu.'
		: wortschatz.fotoSchutz.erklaerung;
	/*
	 * Design „Pinnwand“ (Entwurfsrunde 30.11., wählbar seit 6.12.): die Alben
	 * eines Jahres als Polaroids auf einer Korkwand. Standard bleibt das
	 * Fotoalbum mit Stapeln.
	 */
	const pinnwand = $derived(design('galerie') === 'pinnwand');
</script>

<svelte:head><title>Galerie · Jungschar-Hub</title></svelte:head>

<SeitenKopf archiv="galerie" titel="Galerie" untertitel="Fotos von Aktionen und Gruppenstunden.">
	<!-- Design-Runde B2 (F-53): „So schützen wir die Fotos“ steht im ⓘ. -->
	{#snippet info()}<Erklaerung begriff="fotoSchutz" text="{schutz} {legende}" />{/snippet}
	{#snippet aktionen()}
		{#if leitung}
			<Knopf variante="haupt" onclick={() => (neuOffen = true)}
				><Icon name="plus" groesse={18} /> Album anlegen</Knopf
			>
		{/if}
	{/snippet}
</SeitenKopf>
<AlbumFormular bind:offen={neuOffen} />

{#if !galerieErreichbar()}<div class="abstand"><GalerieFehlt /></div>{/if}
{#if erlaubt === null}
	{#if galerieErreichbar()}<div class="abstand"><Ladegeruest /></div>{/if}
{:else if alben.length === 0}
	<div class="abstand">
		<Leer
			bild="lichtung"
			titel={leitung ? 'Noch keine Alben' : 'Noch keine Alben für euch'}
			text={leitung
				? 'Leg für eine Aktion das erste Album an.'
				: 'Sobald die Leitung ein Album für euch freigibt, steht es hier.'}
		/>
	</div>
{/if}
{#if jahre.length > 0}
	<div class="jahre" role="group" aria-label="Jahr">
		{#each knoepfe as j (j.jahr)}
			<button
				type="button"
				class={['jahr-knopf', { an: j.jahr === jahr }]}
				aria-pressed={j.jahr === jahr}
				onclick={() => (gewaehlt = j.jahr)}>{j.jahr}</button
			>
		{/each}
		{#if aeltere.length > 0}
			<div class="aeltere">
				<Klappwahl
					aria-label="Älteres Jahr wählen"
					wert={aeltere.some((j) => j.jahr === jahr) ? jahr : ''}
					an={aeltere.some((j) => j.jahr === jahr)}
					platzhalter="Älter …"
					optionen={aeltere.map((j) => ({ wert: j.jahr, text: j.jahr }))}
					onwahl={(w) => (gewaehlt = w)}
				/>
			</div>
		{/if}
		<span class="zaehlung">{imJahr.length} {imJahr.length === 1 ? 'Album' : 'Alben'} in {jahr}</span
		>
	</div>

	<div class={['bereich', { einzeln: imJahr.length === 1 && !pinnwand, pinnwand }]}>
		{#if pinnwand}<span class="kork-jahr" aria-hidden="true">{jahr}</span>{/if}
		<ul class="alben">
			{#each imJahr as a, i (a.id)}
				<li class="album" style:--i={i}>
					<!-- Fotostapel: zwei Abzüge liegen schräg hinter dem Titelbild (ruhend, keine Bewegung). -->
					<div class="stapel">
						<!-- Illustriertes Cover, bis es echte, freigegebene Fotos gibt (Brief §13.1). -->
						<img
							class="cover"
							src={bildSrc(albumBild(a), 'gross')}
							alt=""
							width="800"
							height="500"
						/>
						{#if a.anzahl}<span class="zahl"><Icon name="galerie" groesse={14} />{a.anzahl}</span
							>{/if}
						<!-- Sichtbarkeit als Symbol (Entwurfsrunde 30.11.), erklärt im ⓘ der Seite. -->
						<span class="sicht" title="Sichtbar für: {sichtbarkeitKurz(a.sichtbarkeit)}">
							<Icon name={SICHT_ICON[a.sichtbarkeit]} groesse={16} />
							<span class="unsichtbar">Sichtbar für: {sichtbarkeitKurz(a.sichtbarkeit)}</span>
						</span>
					</div>
					<div class="text">
						<div>
							<h2><a href={resolve('/galerie/[id]', { id: a.id })}>{a.titel}</a></h2>
							<p>{a.datum}{a.anzahl ? '' : ' · noch keine Fotos'}</p>
						</div>
						<!-- User 30.11.: Sichtbarkeit, Bearbeiten, Löschen im ⋯ statt einer Auswahl unter jedem Album. -->
						{#if leitung}<div class="menue"><AlbumMenue album={a} /></div>{/if}
					</div>
				</li>
			{/each}
		</ul>
		{#if imJahr.length === 1 && naechste && jahr === jahre[0]?.jahr}
			<div class="bald" aria-label="Als Nächstes">
				<img src={asset('bilder/vignetten/zelt.svg')} alt="" width="96" height="96" />
				<strong>Bald hier: {naechste.titel}</strong>
				<span>Nach jeder Aktion kommen die Fotos dazu.</span>
			</div>
		{/if}
	</div>
{/if}
<!-- Ausnahme zu Design-Runde B2 §2.3/18: ohne den Satz wären die grauen Kacheln unverständlich. -->
{#if alben.some((a) => a.anzahl)}<p class="hinweis">
		Noch sind es Platzhalter statt echter Fotos.
	</p>{/if}

<style>
	.abstand {
		margin-top: var(--abstand-4);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	/* Jahresleiste (Entwurfsrunde 30.11.): drei Jahre als Knöpfe, ältere in der Auswahl. */
	.jahre {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-1) var(--abstand-2);
		margin-top: var(--abstand-4);
		padding-bottom: var(--abstand-3);
		border-bottom: 1px solid var(--farbe-linie);
	}
	.jahr-knopf {
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1px solid transparent;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--text-leise);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s,
			color 0.15s;
	}
	.jahr-knopf:hover {
		background: var(--flaeche-zart);
	}
	.jahr-knopf.an {
		background: var(--navigation);
		color: #fff;
	}
	/* „Älter …“ als Klappwahl; gewählt wie ein aktiver Jahresknopf. */
	.aeltere {
		--klapp-an: var(--navigation);
	}
	.jahr-knopf:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.zaehlung {
		margin-left: auto;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.bereich {
		margin-top: var(--abstand-5);
	}
	.alben {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
		gap: var(--abstand-5) var(--abstand-5);
		align-items: start;
	}
	/* Nur ein Album: der Stapel groß, daneben der Platz für die nächsten Fotos. */
	.einzeln {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: var(--abstand-6, 40px);
		align-items: center;
		max-width: 1100px;
	}
	.einzeln .alben {
		grid-template-columns: minmax(0, 1fr);
	}
	.einzeln h2 {
		font-size: 2rem;
	}
	.album {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	/*
	 * Fotostapel: Das Titelbild liegt als Abzug mit weißem Rand auf zwei
	 * gefächerten Abzügen. Alles ruht; beim Zeigen färbt sich nur der Rand.
	 */
	.stapel {
		position: relative;
		margin: var(--abstand-2) var(--abstand-2) 0;
	}
	.stapel::before,
	.stapel::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: var(--radius-mittel);
		box-shadow: 0 2px 6px rgb(21 40 42 / 0.12);
	}
	.stapel::before {
		background: #efe5cf;
		rotate: -6deg;
	}
	.stapel::after {
		background: #f8f2e4;
		rotate: 4deg;
	}
	.einzeln .stapel::before {
		rotate: -3deg;
	}
	.einzeln .stapel::after {
		rotate: 2deg;
	}
	.cover {
		position: relative;
		z-index: 1;
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		box-sizing: border-box;
		border: 6px solid #fff;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		box-shadow: 0 4px 14px rgb(21 40 42 / 0.16);
		transition: border-color 0.15s;
	}
	.album:hover .cover,
	.album:has(h2 a:focus-visible) .cover {
		border-color: var(--farbe-petrol-100);
	}
	.zahl {
		position: absolute;
		z-index: 2;
		left: 14px;
		bottom: 14px;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: rgb(21 40 42 / 0.78);
		color: #fff;
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.sicht {
		position: absolute;
		z-index: 2;
		top: 12px;
		right: 12px;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: rgb(255 255 255 / 0.94);
		color: var(--text);
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.15);
	}
	.text {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--abstand-2);
		padding: var(--abstand-1) var(--abstand-1) 0;
	}
	/* Über der Klickfläche der Karte, damit das ⋯ bedienbar bleibt. */
	.menue {
		position: relative;
		z-index: 4;
		flex-shrink: 0;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	/* Die ganze Karte öffnet das Album (Link im Titel, Fläche per ::after). */
	h2 a {
		color: inherit;
		text-decoration: none;
	}
	h2 a::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 3;
	}
	h2 a:focus-visible {
		outline: none;
	}
	p {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.bald {
		aspect-ratio: 4 / 3;
		display: grid;
		align-content: center;
		justify-items: center;
		gap: var(--abstand-2);
		padding: var(--abstand-4);
		text-align: center;
		border: 2px dashed var(--farbe-linie);
		border-radius: var(--radius-gross);
		color: var(--text-leise);
	}
	.bald img {
		width: 96px;
		height: 96px;
	}
	.bald strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h3);
		color: var(--text);
	}
	@media (max-width: 759px) {
		.einzeln {
			grid-template-columns: minmax(0, 1fr);
		}
		.bald {
			aspect-ratio: auto;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.album {
			animation: album-rein 0.32s ease-out both;
			animation-delay: calc(var(--i, 0) * 50ms);
		}
	}
	@keyframes album-rein {
		from {
			opacity: 0;
			translate: 0 8px;
		}
	}
	.hinweis {
		margin: 0;
		padding-top: var(--abstand-5);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	/* Pinnwand: Korkwand, je Album ein Polaroid mit Klebestreifen. */
	.pinnwand {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: var(--abstand-3) var(--abstand-6);
		/* Nur so breit wie die Zettel: kein leeres Brett bei einem Album (24.12.). */
		width: fit-content;
		max-width: 100%;
		box-sizing: border-box;
		padding: var(--abstand-4) var(--abstand-5) var(--abstand-6);
		border-radius: var(--radius-gross);
		background: #c99d64 radial-gradient(rgb(110 82 38 / 0.25) 1px, transparent 1.5px) 0 0 / 9px 9px;
		box-shadow: inset 0 0 0 6px #a77b45;
	}
	.kork-jahr {
		flex-basis: 100%;
		font-family: var(--schrift-anzeige);
		font-size: 1.6rem;
		color: #fff;
		text-shadow: 0 1px 2px rgb(0 0 0 / 0.3);
	}
	.pinnwand .alben {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-6) var(--abstand-5);
		padding-top: var(--abstand-2);
	}
	.pinnwand .album {
		box-sizing: border-box;
		width: 230px;
		gap: 0;
		padding: 8px 8px 12px;
		background: var(--papier);
		box-shadow: 0 6px 12px rgb(0 0 0 / 0.22);
		rotate: -2.5deg;
	}
	.pinnwand .album:nth-child(even) {
		rotate: 2deg;
	}
	.pinnwand .album:nth-child(3n) {
		rotate: -1deg;
	}
	.pinnwand .album::before {
		content: '';
		position: absolute;
		z-index: 2;
		top: -9px;
		left: 50%;
		width: 60px;
		height: 18px;
		margin-left: -30px;
		background: rgb(255 255 255 / 0.6);
		rotate: -3deg;
	}
	.pinnwand .stapel {
		margin: 0;
	}
	.pinnwand .stapel::before,
	.pinnwand .stapel::after {
		display: none;
	}
	.pinnwand .cover {
		aspect-ratio: 1;
		border: 0;
		border-radius: 0;
		box-shadow: none;
	}
	.pinnwand .album:hover {
		box-shadow:
			0 0 0 3px var(--farbe-petrol-100),
			0 6px 12px rgb(0 0 0 / 0.22);
	}
	.pinnwand .text {
		padding: var(--abstand-2) 2px 0;
	}
	.pinnwand h2 {
		font-family: 'Segoe Print', 'Bradley Hand', var(--schrift-anzeige);
		font-size: 1rem;
	}
	.pinnwand p {
		font-size: var(--text-etikett);
	}
	.pinnwand .bald {
		aspect-ratio: auto;
		box-sizing: border-box;
		width: 250px;
		max-width: 100%;
		margin-top: var(--abstand-3);
		padding: var(--abstand-5) var(--abstand-4);
		border: 0;
		border-radius: 2px;
		background: #fffdf6 repeating-linear-gradient(transparent 0 21px, #eadfc6 21px 22px);
		box-shadow: 0 8px 18px rgb(0 0 0 / 0.18);
		rotate: 1.5deg;
	}
	@media (max-width: 559px) {
		.pinnwand {
			padding: var(--abstand-3) var(--abstand-3) var(--abstand-5);
		}
		.pinnwand .alben {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: var(--abstand-5) var(--abstand-3);
		}
		.pinnwand .album {
			width: auto;
		}
		.pinnwand .bald {
			width: 100%;
		}
	}
	/* Dunkel (Runde 7.12.): dunkler Knopf auf dem Bild, Icon bleibt sichtbar. */
	:global(:root[data-modus='dunkel']) .sicht {
		background: color-mix(in srgb, var(--flaeche) 94%, transparent);
	}
</style>
