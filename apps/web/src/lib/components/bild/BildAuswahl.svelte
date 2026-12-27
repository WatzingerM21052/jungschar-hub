<script lang="ts" generics="T extends string">
	import type { Snippet } from 'svelte';
	import { bildSrc, type BildVorlage } from '#lib/bilder.ts';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { istEigenesBild, type EigenesBild } from '#lib/eigenesBild.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import BildHochladen from './BildHochladen.svelte';
	import BildVorlagen from './BildVorlagen.svelte';

	/*
	 * Ein Bild wählen (User 26.12.): Im Formular stehen nur die kleine Vorschau
	 * und ein Knopf, die Auswahl selbst liegt in einem Dialog. Gemeinsamer
	 * Baustein für alle Bilder: Vorlage, oder im echten Konto ein eigenes Bild
	 * (Entscheidung 0028). Die Testversion speichert keine Dateien.
	 */
	let {
		wert = $bindable(),
		vorlagen,
		bezeichnung,
		quadrat = false,
		gemalt
	}: {
		wert: T | EigenesBild;
		vorlagen: readonly BildVorlage<T>[];
		/** Wofür das Bild ist, z. B. „Titelbild“. */
		bezeichnung: string;
		/** Quadratische Bilder statt 3:2. */
		quadrat?: boolean;
		/** Malt Vorlagen, die keine Datei sind (Szenen der Ideenkiste). */
		gemalt?: Snippet<[T]>;
	} = $props();

	const eigenes = (id: EigenesBild): BildVorlage<EigenesBild> => ({
		id,
		name: 'Eigenes Bild',
		bild: bildSrc(id)
	});
	const aktuell = $derived(
		istEigenesBild(wert) ? eigenes(wert) : (vorlagen.find((v) => v.id === wert) ?? vorlagen[0])
	);
	let offen = $state(false);
	// Bis „Übernehmen“ bleibt das bisherige Bild.
	let entwurf = $state<T | EigenesBild>(wert);
	/** Das eigene Bild bleibt wählbar, auch wenn man zwischendurch eine Vorlage antippt. */
	let hochgeladen = $state<EigenesBild>();
	const auswahl = $derived([...(hochgeladen ? [eigenes(hochgeladen)] : []), ...vorlagen]);
	let laeuft = $state.raw<Promise<string | undefined>>();
	function oeffnen() {
		entwurf = aktuell.id;
		hochgeladen = istEigenesBild(aktuell.id) ? aktuell.id : undefined;
		laeuft = undefined;
		offen = true;
	}
	/** Lädt das Bild noch, wartet der Dialog darauf. Wer inzwischen anderes wählt, braucht es nicht mehr. */
	async function uebernehmen(): Promise<string | undefined> {
		const fehler = await laeuft;
		if (fehler && entwurf === aktuell.id) return 'Das Bild ist noch nicht hochgeladen.';
		wert = entwurf;
	}
</script>

<div class="auswahl">
	{#if gemalt && !istEigenesBild(aktuell.id)}
		<div class="gemalt">{@render gemalt(aktuell.id)}</div>
	{:else}
		<img class:quadrat src={aktuell.bild} alt="" width="600" height={quadrat ? 600 : 400} />
	{/if}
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
	absenden={uebernehmen}
>
	<!-- Erst beim Öffnen, damit die Vorlagen nicht umsonst laden. -->
	{#if offen}
		{#if geraet.echt}
			<BildHochladen
				bind:laeuft
				onfertig={(bild) => {
					hochgeladen = bild;
					entwurf = bild;
				}}
				onverworfen={() => (laeuft = undefined)}
			/>
			<h3 class="oder">{hochgeladen ? 'Deine Auswahl' : 'Oder eine Vorlage'}</h3>
		{/if}
		<BildVorlagen bind:wert={entwurf} vorlagen={auswahl} {bezeichnung} {quadrat} {gemalt} />
	{/if}
</Bestaetigung>

<style>
	.auswahl {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-width: 0;
	}
	img,
	.gemalt {
		flex: 0 1 126px;
		min-width: 72px;
		width: 126px;
		height: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		overflow: hidden;
		border-radius: var(--radius-mittel);
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	img.quadrat {
		flex-basis: 84px;
		width: 84px;
		aspect-ratio: 1;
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
	.oder {
		margin: var(--abstand-4) 0 var(--abstand-3);
		font-family: inherit;
		font-size: var(--text-mittel);
	}
</style>
