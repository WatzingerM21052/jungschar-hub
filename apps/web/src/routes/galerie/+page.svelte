<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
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
	import { melden } from '#lib/meldung.svelte.ts';

	// Testversion: bewusst keine Fotos. Alben zeigen nur Titel, Anzahl und Sichtbarkeit.
	const leitung = $derived(demo.rolle === 'leitung');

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
<p class="hinweis">In der Testversion sind bewusst keine Fotos hinterlegt.</p>

{#if oeffentlich}
	<Bestaetigung
		bind:offen={frageOffen}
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
	.aendern {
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
	.alben {
		list-style: none;
		margin: var(--abstand-4) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
		gap: var(--abstand-3);
	}
	.album {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-3);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.cover {
		aspect-ratio: 16 / 10;
		border-radius: var(--radius-mittel);
		display: grid;
		grid-template-columns: 2fr 1fr;
		grid-template-rows: 1fr 1fr;
		gap: var(--abstand-1);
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
		padding: 0 var(--abstand-1) var(--abstand-1);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	h2 {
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
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--navigation);
		font-size: var(--text-klein);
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
	.auge {
		flex-shrink: 0;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: currentColor;
	}
	.hinweis {
		padding-top: var(--abstand-4);
	}
</style>
