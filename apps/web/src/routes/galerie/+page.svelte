<script lang="ts">
	import { albumImArchiv } from '#lib/demo/archiv.svelte.ts';
	import { asset, resolve } from '$app/paths';
	import { SICHT_ICON } from '#lib/components/galerie/sichtbarkeit.ts';
	import { aktionen, naechsteAktion } from '#lib/demo/aktionen.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { albumBild } from '#lib/bilder.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import {
		sichtbarkeitKinder,
		sichtbarkeitKurz,
		sichtbarkeiten,
		type Album,
		type Sichtbarkeit
	} from '#lib/demo/galerie.ts';
	import { albumSichtbarkeit, demo } from '#lib/demo/zustand.svelte.ts';
	import { istJungscharLeitung } from '#lib/verwaltung/rechte.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { albumAlsNeuigkeitErlaubt } from '#lib/neuigkeiten.ts';
	import Leer from '#lib/components/Leer.svelte';
	import Icon from '#lib/components/Icon.svelte';

	// Testversion: bewusst keine Fotos. Alben zeigen nur Titel, Anzahl und Sichtbarkeit.
	// P0b: nicht für reine Minis-Verantwortliche.
	const ichPerson = $derived(demo.personen.find((p) => p.id === demo.ichId));
	const leitung = $derived(
		demo.rolle === 'leitung' && !!ichPerson && istJungscharLeitung(ichPerson)
	);

	/*
	 * Welche Alben das Konto sieht (Entscheidung 11.11.2026, Review F2): Familien,
	 * Jugendliche und Mitglieder nur Alben für alle Familien der Jungschar und
	 * öffentliche. Wer bei einer Aktion dabei war, weiß erst das Backend (#38),
	 * darum bleiben Alben „Nur wer dabei war“ bis dahin bei ihnen ausgeblendet.
	 * Dieselbe Regel wie bei den Neuigkeiten der Startseite. Die Leitung sieht alle.
	 */
	const erlaubt = $derived(demo.alben.filter((a) => albumAlsNeuigkeitErlaubt(a, demo.rolle)));
	// Archiv (28.11.): Alben, die älter als ein Jahr sind, stehen auf der Seite „Archiv“.
	const alben = $derived(erlaubt.filter((a) => !albumImArchiv(a)));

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
	const naechste = $derived(naechsteAktion(aktionen, demoStichtag(tagSchluessel(new Date()))));
	const legende = `Das Symbol am Album zeigt, wer es sieht: Schloss für ${sichtbarkeitKurz('teilnehmende')}, Gruppe für ${sichtbarkeitKurz('jungschar')}, Kompass für „${sichtbarkeitKurz('oeffentlich')}“.`;

	// Sichtbarkeit sofort ändern, mit Rückgängig (Spez. §4.1). Nur „Öffentlich“
	// fragt nach, weil die Fotos dann für alle im Internet zu sehen sind.
	let oeffentlich = $state<Album | null>(null);
	let frageOffen = $state(false);

	function aendern(a: Album, e: Event) {
		const auswahl = e.currentTarget as HTMLSelectElement;
		const neu = auswahl.value as Sichtbarkeit;
		if (neu === 'oeffentlich') {
			// Erst nach der Rückfrage übernehmen; bis dahin bleibt die alte Auswahl stehen.
			auswahl.value = a.sichtbarkeit;
			oeffentlich = a;
			frageOffen = true;
			return;
		}
		uebernehmen(a, neu);
	}

	function uebernehmen(a: Album, neu: Sichtbarkeit) {
		const umkehr = albumSichtbarkeit(a.id, neu);
		if (umkehr)
			melden(`„${a.titel}“ ist jetzt sichtbar für: ${sichtbarkeitKurz(neu)}.`, {
				rueckgaengig: umkehr
			});
	}
</script>

<svelte:head><title>Galerie · Jungschar-Hub</title></svelte:head>

<SeitenKopf archiv="galerie" titel="Galerie" untertitel="Fotos von Aktionen und Gruppenstunden.">
	<!-- Design-Runde B2 (F-53): „So schützen wir die Fotos“ steht im ⓘ. -->
	{#snippet info()}<Erklaerung
			begriff="fotoSchutz"
			text="{wortschatz.fotoSchutz.erklaerung} {legende}"
		/>{/snippet}
</SeitenKopf>

{#if alben.length === 0}
	<div class="abstand">
		<Leer
			bild="lichtung"
			titel="Noch keine Alben für euch"
			text="Sobald die Leitung ein Album für alle Familien freigibt, steht es hier."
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
			<label class="aeltere">
				<span class="unsichtbar">Älteres Jahr wählen</span>
				<select
					class={{ an: aeltere.some((j) => j.jahr === jahr) }}
					value={aeltere.some((j) => j.jahr === jahr) ? jahr : ''}
					onchange={(e) => (gewaehlt = e.currentTarget.value || gewaehlt)}
				>
					<option value="">Älter …</option>
					{#each aeltere as j (j.jahr)}<option value={j.jahr}>{j.jahr}</option>{/each}
				</select>
			</label>
		{/if}
		<span class="zaehlung">{imJahr.length} {imJahr.length === 1 ? 'Album' : 'Alben'} in {jahr}</span
		>
	</div>

	<div class={['bereich', { einzeln: imJahr.length === 1 }]}>
		<ul class="alben">
			{#each imJahr as a, i (a.id)}
				<li class="album" style:--i={i}>
					<!-- Fotostapel: zwei Abzüge liegen schräg hinter dem Titelbild (ruhend, keine Bewegung). -->
					<div class="stapel">
						<!-- Illustriertes Cover, bis es echte, freigegebene Fotos gibt (Brief §13.1). -->
						<img class="cover" src={asset(albumBild(a.id))} alt="" width="800" height="500" />
						<span class="zahl"><Icon name="galerie" groesse={13} />{a.anzahl}</span>
						<!-- Sichtbarkeit als Symbol (Entwurfsrunde 30.11.), erklärt im ⓘ der Seite. -->
						<span class="sicht" title="Sichtbar für: {sichtbarkeitKurz(a.sichtbarkeit)}">
							<Icon name={SICHT_ICON[a.sichtbarkeit]} groesse={15} />
							<span class="unsichtbar">Sichtbar für: {sichtbarkeitKurz(a.sichtbarkeit)}</span>
						</span>
					</div>
					<div class="text">
						<h2><a href={resolve('/galerie/[id]', { id: a.id })}>{a.titel}</a></h2>
						<p>{a.datum}</p>
					</div>
					{#if leitung}
						<label class="aendern">
							<span>Wer darf es sehen?</span>
							<select
								aria-label="Sichtbarkeit von {a.titel}"
								value={a.sichtbarkeit}
								onchange={(e) => aendern(a, e)}
							>
								{#each sichtbarkeiten as st (st.id)}
									<option value={st.id}>{st.titel}</option>
								{/each}
							</select>
							<!-- Design-Runde D2: welche Zustimmung ein Kind in diesem Album braucht. -->
							<small class="kinder">{sichtbarkeitKinder(a.sichtbarkeit)}</small>
						</label>
					{/if}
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
<p class="hinweis">Testversion: Platzhalter statt echter Fotos.</p>

{#if oeffentlich}
	<Bestaetigung
		bind:offen={frageOffen}
		rueckmeldung="oeffentlich"
		titel="„{oeffentlich.titel}“ öffentlich machen?"
		bestaetigenText="Ja, öffentlich"
		gefaehrlich
		onbestaetigen={() => oeffentlich && uebernehmen(oeffentlich, 'oeffentlich')}
	>
		<InfoBox art="achtung" titel="Öffentlich heißt: für alle im Internet">
			{sichtbarkeitKinder('oeffentlich')} Alle anderen werden automatisch ausgeblendet.
		</InfoBox>
	</Bestaetigung>
{/if}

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
	.jahr-knopf,
	.aeltere select {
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
	.jahr-knopf:hover,
	.aeltere select:hover {
		background: var(--farbe-petrol-50);
	}
	.jahr-knopf.an,
	.aeltere select.an {
		background: var(--navigation);
		color: #fff;
	}
	.aeltere select {
		border-color: var(--farbe-linie);
		background: var(--flaeche);
	}
	.jahr-knopf:focus-visible,
	.aeltere select:focus-visible {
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
		font-size: var(--text-h1, 2rem);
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
		flex-direction: column;
		gap: 2px;
		padding: var(--abstand-1) var(--abstand-1) 0;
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
		font-size: 14px;
	}
	.aendern {
		position: relative;
		z-index: 4;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		padding: 0 var(--abstand-1);
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text-leise);
	}
	.aendern select {
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
	}
	.kinder {
		font-weight: 500;
		line-height: 1.4;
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
</style>
