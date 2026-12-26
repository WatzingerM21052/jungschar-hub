<script lang="ts" generics="T extends string">
	import type { BildVorlage } from '#lib/bilder.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import BildVorlagen from './BildVorlagen.svelte';

	/*
	 * Ein Bild wählen (User 26.12.): Im Formular stehen nur die kleine Vorschau
	 * und ein Knopf, die Auswahl selbst liegt in einem Dialog. Gemeinsamer
	 * Baustein für alle Bilder. Hochladen und Kamera kommen hier dazu, sobald
	 * der Server Dateien speichert.
	 */
	let {
		wert = $bindable(),
		vorlagen,
		bezeichnung
	}: {
		wert: T;
		vorlagen: readonly BildVorlage<T>[];
		/** Wofür das Bild ist, z. B. „Titelbild“. */
		bezeichnung: string;
	} = $props();

	const aktuell = $derived(vorlagen.find((v) => v.id === wert) ?? vorlagen[0]);
	let offen = $state(false);
	// Bis „Übernehmen“ bleibt das bisherige Bild.
	let entwurf = $state<T>(wert);
	function oeffnen() {
		entwurf = aktuell.id;
		offen = true;
	}
</script>

<div class="auswahl">
	<img src={aktuell.bild} alt="" width="600" height="400" />
	<div class="worte">
		<span class="name">{aktuell.name}</span>
		<Knopf aria-label="Bild auswählen: {bezeichnung}" onclick={oeffnen}>Bild auswählen</Knopf>
	</div>
</div>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="galerie"
	titel="{bezeichnung} auswählen"
	bestaetigenText="Übernehmen"
	onbestaetigen={() => (wert = entwurf)}
>
	<!-- Erst beim Öffnen, damit die Vorlagen nicht umsonst laden. -->
	{#if offen}<BildVorlagen bind:wert={entwurf} {vorlagen} {bezeichnung} />{/if}
</Bestaetigung>

<style>
	.auswahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
	}
	img {
		flex: 0 1 126px;
		min-width: 72px;
		width: 126px;
		height: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		border-radius: var(--radius-mittel);
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	.worte {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-2);
		flex: none;
		white-space: nowrap;
	}
	.name {
		font-weight: 700;
	}
</style>
