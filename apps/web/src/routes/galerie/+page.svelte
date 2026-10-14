<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import {
		sichtbarkeitKurz,
		sichtbarkeiten,
		type Album,
		type Sichtbarkeit
	} from '#lib/demo/galerie.ts';
	import { albumSichtbarkeit, demo } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	// Testversion: bewusst keine Fotos. Alben zeigen nur Titel, Anzahl und Sichtbarkeit.
	const leitung = $derived(demo.rolle === 'leitung');

	let album = $state<Album | null>(null);
	let dialogOffen = $state(false);
	let auswahl = $state<Sichtbarkeit>('teilnehmende');

	function oeffnen(a: Album) {
		album = a;
		auswahl = a.sichtbarkeit;
		dialogOffen = true;
	}

	function speichern() {
		if (!album || auswahl === album.sichtbarkeit) return;
		albumSichtbarkeit(album.id, auswahl);
		melden(`„${album.titel}“ ist jetzt sichtbar für: ${sichtbarkeitKurz(auswahl)}.`);
	}
</script>

<svelte:head><title>Galerie · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Galerie" untertitel="Fotos von Aktionen und Gruppenstunden." />

<InfoBox titel="So schützen wir die Fotos">
	Die Leitung legt bei jedem Album fest, wer es sehen darf. Zwei Leiter*innen geben jedes Foto frei.
	Die Fotos bleiben dauerhaft im Album. Ein Kind ist darauf aber nur zu sehen, solange seine Familie
	zustimmt. Ein Widerruf blendet es sofort aus.
</InfoBox>

<ul class="alben">
	{#each demo.alben as a (a.id)}
		<li class="album">
			<div class="cover" style="--farbe: {a.farbe}" aria-hidden="true">
				<i></i><i></i><i></i>
			</div>
			<div class="text">
				<h2>{a.titel}</h2>
				<p>{a.datum} · {a.anzahl} Fotos</p>
				<p class="sichtbar" class:offen={a.sichtbarkeit === 'oeffentlich'}>
					<span class="auge" aria-hidden="true"></span>
					<span>Sichtbar für: <strong>{sichtbarkeitKurz(a.sichtbarkeit)}</strong></span>
				</p>
			</div>
			{#if leitung}
				<button
					type="button"
					class="aendern"
					aria-label="Sichtbarkeit von {a.titel} ändern"
					onclick={() => oeffnen(a)}>Sichtbarkeit ändern</button
				>
			{/if}
		</li>
	{/each}
</ul>
<p class="hinweis">In der Testversion sind bewusst keine Fotos hinterlegt.</p>

{#if album}
	<Bestaetigung
		bind:offen={dialogOffen}
		titel="Wer darf „{album.titel}“ sehen?"
		bestaetigenText="Speichern"
		onbestaetigen={speichern}
	>
		<fieldset>
			<legend class="unsichtbar">Sichtbarkeit</legend>
			{#each sichtbarkeiten as s (s.id)}
				<label class="wahl" class:gewaehlt={auswahl === s.id}>
					<input type="radio" name="sichtbarkeit" value={s.id} bind:group={auswahl} />
					<span>
						<strong>{s.titel}</strong>
						<span class="wahl-text">{s.text}</span>
					</span>
				</label>
			{/each}
		</fieldset>
		{#if auswahl === 'oeffentlich'}
			<div class="warnung">
				<InfoBox art="achtung" titel="Öffentlich heißt: für alle im Internet">
					Kinder sind nur zu sehen, wenn ihre Familie Fotos im Internet erlaubt hat. Alle anderen
					werden automatisch ausgeblendet.
				</InfoBox>
			</div>
		{/if}
	</Bestaetigung>
{/if}

<style>
	.alben {
		list-style: none;
		margin: 16px 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
		gap: 14px;
	}
	.album {
		background: var(--flaeche);
		border-radius: var(--radius-karte);
		padding: 12px;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.cover {
		aspect-ratio: 16 / 10;
		border-radius: 18px;
		display: grid;
		grid-template-columns: 2fr 1fr;
		grid-template-rows: 1fr 1fr;
		gap: 4px;
		overflow: hidden;
	}
	.cover i {
		background: color-mix(in srgb, var(--farbe) 35%, #ffffff);
	}
	.cover i:first-child {
		grid-row: span 2;
		background: color-mix(in srgb, var(--farbe) 60%, #ffffff);
	}
	.text {
		padding: 0 4px 4px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 21px;
	}
	p {
		margin: 0;
		color: var(--text-leise);
		font-size: 14px;
	}
	.sichtbar {
		display: flex;
		align-items: center;
		gap: 6px;
		align-self: flex-start;
		margin-top: 4px;
		padding: 5px 12px;
		border-radius: 14px;
		background: var(--akzent-hell);
		color: var(--navigation);
		font-size: 13px;
	}
	.sichtbar.offen {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	.auge {
		flex-shrink: 0;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: currentColor;
	}
	.aendern {
		align-self: flex-start;
		min-height: 44px;
		padding: 0 16px;
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.hinweis {
		padding-top: 16px;
	}
	fieldset {
		border: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.wahl {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 12px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: 16px;
		cursor: pointer;
		color: var(--text);
	}
	.wahl.gewaehlt {
		border-color: var(--akzent);
		background: var(--farbe-petrol-50);
	}
	.wahl input {
		margin: 3px 0 0;
		width: 18px;
		height: 18px;
		accent-color: var(--akzent);
		flex-shrink: 0;
	}
	.wahl span {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.wahl-text {
		font-size: 14px;
		color: var(--text-leise);
	}
	.warnung {
		margin-top: 10px;
	}
</style>
