<script lang="ts">
	import { onDestroy } from 'svelte';
	import { bildSenden, bildVorbereiten, type Vorbereitet } from '#lib/bildHochladen.ts';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import type { EigenesBild } from '#lib/eigenesBild.ts';

	/*
	 * Eigenes Bild hochladen (Entscheidung 0028): irgendwo in den Dialog ziehen,
	 * auswählen, einfügen (Strg+V) oder am Handy gleich fotografieren. Es wird sofort verkleinert und
	 * geschickt. Klappt das nicht, bleibt das Bild für einen zweiten Versuch da.
	 */
	let {
		laeuft = $bindable(),
		onfertig,
		onverworfen
	}: {
		/** Das Hochladen, solange es dauert. Ergebnis: Fehlertext oder nichts. */
		laeuft?: Promise<string | undefined>;
		onfertig: (bild: EigenesBild) => void;
		/** Nach einem Fehler nimmt jemand doch etwas anderes. */
		onverworfen: () => void;
	} = $props();

	const uid = $props.id();
	/** Zählt mit, weil jedes Element darunter eigene Ereignisse schickt. */
	let ziehtUeber = $state(0);
	const ziehen = $derived(ziehtUeber > 0);
	let arbeitet = $state(false);
	let fehler = $state('');
	let vorschau = $state('');
	/** Vorbereitet, aber noch nicht am Server. */
	let bereit = $state.raw<Vorbereitet>();
	/** Nur das zuletzt gewählte Bild zählt. */
	let nummer = 0;

	function vorschauSetzen(neu: string) {
		if (vorschau) URL.revokeObjectURL(vorschau);
		vorschau = neu;
	}
	onDestroy(() => {
		nummer++;
		vorschauSetzen('');
	});

	async function hochladen(datei?: File): Promise<string | undefined> {
		const diese = ++nummer;
		arbeitet = true;
		fehler = '';
		const ende = (grund: string) => {
			if (diese !== nummer) return undefined;
			fehler = grund;
			arbeitet = false;
			return grund;
		};
		if (datei) {
			bereit = undefined;
			vorschauSetzen('');
			const e = await bildVorbereiten(datei);
			if (diese !== nummer) return;
			if ('fehler' in e) return ende(e.fehler);
			bereit = e;
			vorschauSetzen(URL.createObjectURL(e.klein));
		}
		if (!bereit) return ende('Bitte noch einmal wählen.');
		const e = await bildSenden(bereit);
		if (diese !== nummer) return;
		if ('fehler' in e) return ende(e.fehler);
		arbeitet = false;
		bereit = undefined;
		vorschauSetzen('');
		onfertig(e.bild);
	}
	const starten = (datei?: File) => (laeuft = hochladen(datei));
	function gewaehlt(e: Event & { currentTarget: HTMLInputElement }) {
		const datei = e.currentTarget.files?.[0];
		// Dieselbe Datei soll sich noch einmal wählen lassen.
		e.currentTarget.value = '';
		if (datei) starten(datei);
	}
	const mitDatei = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
	/** Ohne das öffnet der Browser eine danebengefallene Datei statt der App. */
	function drueber(e: DragEvent) {
		if (mitDatei(e)) e.preventDefault();
	}
	function abgelegt(e: DragEvent) {
		if (!mitDatei(e)) return;
		e.preventDefault();
		ziehtUeber = 0;
		const datei = e.dataTransfer?.files[0];
		if (datei && !arbeitet) starten(datei);
	}
	function eingefuegt(e: ClipboardEvent) {
		const datei = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
		if (!datei || arbeitet) return;
		e.preventDefault();
		starten(datei);
	}
	function verwerfen() {
		nummer++;
		bereit = undefined;
		fehler = '';
		vorschauSetzen('');
		onverworfen();
	}
</script>

<svelte:window
	ondragenter={(e) => mitDatei(e) && ziehtUeber++}
	ondragleave={(e) => mitDatei(e) && (ziehtUeber = Math.max(0, ziehtUeber - 1))}
	ondragover={drueber}
	ondrop={abgelegt}
	onpaste={eingefuegt}
/>

<div class="flaeche" class:ziehen class:stand={!!vorschau} role="group" aria-label="Eigenes Bild">
	{#if vorschau}
		<span class="foto"><img src={vorschau} alt="" /></span>
		<div class="worte" aria-live="polite">
			{#if arbeitet}
				<strong>Wird hochgeladen …</strong>
				<span class="balken" aria-hidden="true"></span>
			{:else}
				<p class="fehler" role="alert">{fehler}</p>
				<div class="wege">
					<Knopf onclick={() => starten()}>Noch einmal versuchen</Knopf>
					<Knopf variante="leise" onclick={verwerfen}>Doch nicht</Knopf>
				</div>
			{/if}
		</div>
	{:else}
		<span class="kachel" aria-hidden="true"><Icon name="upload" groesse={24} /></span>
		<div class="worte">
			<strong class="nur-maus">{ziehen ? 'Jetzt loslassen' : 'Bild hierher ziehen'}</strong>
			<strong class="nur-finger">Eigenes Bild</strong>
			<span class="regel" id="regel-{uid}">Nur Sachen und Orte, bitte keine Personen.</span>
			{#if fehler}<p class="fehler" role="alert">{fehler}</p>{/if}
		</div>
		<div class="wege">
			<label class="weg nur-finger">
				<input
					type="file"
					accept="image/*"
					capture="environment"
					disabled={arbeitet}
					aria-describedby="regel-{uid}"
					onchange={gewaehlt}
				/>
				<Icon name="camera" groesse={18} /> Foto machen
			</label>
			<label class="weg">
				<input
					type="file"
					accept="image/*"
					disabled={arbeitet}
					aria-describedby="regel-{uid}"
					onchange={gewaehlt}
				/>
				<Icon name="galerie" groesse={18} />
				{arbeitet ? 'Einen Moment …' : 'Bild hochladen'}
			</label>
		</div>
	{/if}
</div>

<style>
	.flaeche {
		display: flex;
		align-items: center;
		gap: var(--abstand-3) var(--abstand-4);
		padding: var(--abstand-4);
		border: 1.5px dashed var(--farbe-petrol-500);
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
		transition:
			background-color 0.15s,
			border-color 0.15s,
			box-shadow 0.15s;
	}
	.flaeche.stand {
		border-style: solid;
		border-color: var(--farbe-linie);
	}
	.flaeche.ziehen {
		border-style: solid;
		border-color: var(--akzent);
		background: var(--akzent-hell);
		box-shadow: inset 0 0 0 2px var(--akzent);
	}
	.kachel {
		flex: none;
		display: grid;
		place-items: center;
		width: 52px;
		height: 52px;
		border-radius: 50%;
		background: var(--flaeche);
		color: var(--akzent);
		box-shadow: 0 0 0 1px var(--farbe-linie);
		transition:
			background-color 0.15s,
			color 0.15s;
	}
	.ziehen .kachel {
		background: var(--akzent);
		color: var(--flaeche);
	}
	.worte {
		flex: 1 1 0;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.regel {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.wege {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	/* Sieht aus wie ein Knopf, ist aber ein echtes Dateifeld. */
	.weg {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--akzent);
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
	}
	.weg:hover {
		background: var(--akzent-hell);
	}
	.weg:has(:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.weg:has(:disabled) {
		border-color: var(--farbe-linie);
		color: var(--text-leise);
		cursor: default;
	}
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		opacity: 0;
		cursor: inherit;
		font-size: 0;
	}
	.foto {
		flex: none;
		display: block;
		width: 104px;
		height: 78px;
		overflow: hidden;
		border-radius: var(--radius-klein);
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	.foto img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.balken {
		position: relative;
		height: 6px;
		margin-top: var(--abstand-2);
		overflow: hidden;
		border-radius: 3px;
		background: var(--farbe-linie);
	}
	.balken::after {
		content: '';
		position: absolute;
		inset: 0 60% 0 0;
		border-radius: inherit;
		background: var(--akzent);
		animation: laufen 1.2s ease-in-out infinite alternate;
	}
	@keyframes laufen {
		to {
			translate: 150% 0;
		}
	}
	.fehler {
		margin: 0 0 var(--abstand-2);
		color: var(--warnung);
		font-weight: 700;
	}
	/* Mit der Maus wird gezogen, mit dem Finger fotografiert. */
	.nur-finger {
		display: none;
	}
	@media (pointer: coarse) {
		.nur-maus {
			display: none;
		}
		.nur-finger {
			display: block;
		}
		.weg.nur-finger {
			display: inline-flex;
		}
	}
	/* Schmal: Knöpfe über die ganze Breite, gut mit dem Daumen zu treffen. */
	@media (max-width: 599px) {
		.flaeche:not(.stand) {
			flex-wrap: wrap;
		}
		.flaeche:not(.stand) .wege {
			flex-basis: 100%;
		}
		.weg {
			flex: 1 1 0;
			padding: 0 var(--abstand-2);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.balken::after {
			animation: none;
			inset: 0;
			opacity: 0.5;
		}
	}
</style>
