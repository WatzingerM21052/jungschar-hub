<script lang="ts">
	import { albumImArchiv } from '#lib/demo/archiv.svelte.ts';
	import { asset } from '$app/paths';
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
	import type { IconName } from '#lib/icons.ts';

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
	/** Symbol je Sichtbarkeit, von eng (wer dabei war) bis weit (öffentlich). */
	const SICHT_ICON: Record<Sichtbarkeit, IconName> = {
		teilnehmende: 'user-check',
		jungschar: 'users-round',
		oeffentlich: 'entdecken'
	};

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
	{#snippet info()}<Erklaerung begriff="fotoSchutz" />{/snippet}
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
{#each jahre as gruppe (gruppe.jahr)}
	<section class="jahr" aria-labelledby="jahr-{gruppe.jahr}">
		<h2 class="jahreszahl" id="jahr-{gruppe.jahr}">
			{gruppe.jahr}<span class="anzahl"
				>{gruppe.alben.length} {gruppe.alben.length === 1 ? 'Album' : 'Alben'}</span
			>
		</h2>
		<ul class="alben">
			{#each gruppe.alben as a, i (a.id)}
				<li class="album" style:--i={i}>
					<!-- Fotostapel: zwei Abzüge liegen schräg hinter dem Titelbild (ruhend, keine Bewegung). -->
					<div class="stapel">
						<!-- Illustriertes Cover, bis es echte, freigegebene Fotos gibt (Brief §13.1). -->
						<img class="cover" src={asset(albumBild(a.id))} alt="" width="800" height="500" />
						<span class="zahl">{a.anzahl} Fotos</span>
					</div>
					<div class="text">
						<h3>{a.titel}</h3>
						<p>{a.datum}</p>
						<p class="sichtbar" class:offen={a.sichtbarkeit === 'oeffentlich'}>
							<Icon name={SICHT_ICON[a.sichtbarkeit]} groesse={16} />
							<span>Sichtbar für: <strong>{sichtbarkeitKurz(a.sichtbarkeit)}</strong></span>
						</p>
						<!-- Design-Runde D2: welche Zustimmung ein Kind in diesem Album braucht. -->
						<p class="kinder">{sichtbarkeitKinder(a.sichtbarkeit)}</p>
					</div>
					{#if leitung}
						<label class="aendern">
							<span>Wer darf es sehen?</span>
							<select
								aria-label="Sichtbarkeit von {a.titel}"
								value={a.sichtbarkeit}
								onchange={(e) => aendern(a, e)}
							>
								{#each sichtbarkeiten as s (s.id)}
									<option value={s.id}>{s.titel}</option>
								{/each}
							</select>
						</label>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/each}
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
	.aendern {
		padding: 0 var(--abstand-4) var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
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
	.jahr {
		margin-top: var(--abstand-5);
	}
	.jahreszahl {
		display: flex;
		align-items: baseline;
		gap: var(--abstand-3);
		margin: 0;
		padding-bottom: var(--abstand-2);
		border-bottom: 1px solid var(--farbe-linie);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.jahreszahl .anzahl {
		font-family: var(--schrift-text);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.alben {
		list-style: none;
		margin: var(--abstand-4) 0 0;
		padding: 0;
		display: grid;
		/* Rework P11: große Albumkarten, höchstens so breit, dass das Cover nicht riesig wird. */
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
		gap: var(--abstand-4);
		align-items: start;
	}
	.album {
		max-width: 520px;
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		display: flex;
		flex-direction: column;
	}
	/*
	 * Fotostapel (Paket 4): Das Titelbild liegt als Abzug mit weißem Rand auf
	 * zwei leicht verdrehten Abzügen. Alles ruht, nichts bewegt sich beim Zeigen.
	 */
	.stapel {
		position: relative;
		margin: var(--abstand-4) var(--abstand-4) 0;
	}
	.stapel::before,
	.stapel::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: var(--radius-mittel);
		border: 1px solid rgb(21 40 42 / 0.1);
		box-shadow: 0 1px 4px rgb(21 40 42 / 0.1);
	}
	.stapel::before {
		background: #efe7d6;
		rotate: -4deg;
		translate: -6px 3px;
	}
	.stapel::after {
		background: #f6f1e6;
		rotate: 3deg;
		translate: 7px 2px;
	}
	.cover {
		position: relative;
		z-index: 1;
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 10;
		object-fit: cover;
		box-sizing: border-box;
		border: 6px solid var(--flaeche);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		box-shadow: 0 2px 8px rgb(21 40 42 / 0.14);
	}
	.zahl {
		position: absolute;
		z-index: 2;
		right: 14px;
		bottom: 14px;
		padding: 2px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: rgb(21 40 42 / 0.72);
		color: #fff;
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.text {
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	p {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.sichtbar {
		display: flex;
		align-items: center;
		gap: var(--abstand-1);
		align-self: flex-start;
		margin-top: var(--abstand-1);
		padding: var(--abstand-1) var(--abstand-3);
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--navigation);
		font-size: var(--text-etikett);
	}
	.kinder {
		margin-top: var(--abstand-1);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.sichtbar.offen {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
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
		padding-top: var(--abstand-4);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
</style>
