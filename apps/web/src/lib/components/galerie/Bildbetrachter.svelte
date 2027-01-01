<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fotoUrl } from '#lib/components/galerie/fotoUrl.ts';
	import Icon from '#lib/components/Icon.svelte';
	import type { AlbumFoto } from '#lib/demo/galerie.ts';

	/*
	 * Bildbetrachter (Entwurfsrunde 30.11.): dunkle Bühne über der ganzen
	 * Seite, ein Foto groß in der Mitte, egal welches Format (hoch, quer,
	 * winzig, riesig). Kleine Bilder werden höchstens doppelt so groß gezeigt,
	 * damit sie nicht verschwimmen. Blättern mit Pfeilen, Pfeiltasten oder
	 * Wischen, unten ein Streifen zum Springen. Escape schließt (natives
	 * <dialog>). Beim Öffnen wächst das Foto aus dem Raster (View Transition,
	 * Seite steuert das), sonst blendet es ein.
	 */
	let {
		fotos,
		titel,
		index = $bindable(0),
		offen = $bindable(false),
		werkzeuge
	}: {
		fotos: AlbumFoto[];
		titel: string;
		index?: number;
		offen?: boolean;
		/** Was die Leitung mit dem gezeigten Foto tun kann, oben neben dem Kreuz. */
		werkzeuge?: Snippet<[number]>;
	} = $props();

	let dialog = $state<HTMLDialogElement>();
	let streifen = $state<HTMLElement>();
	const foto = $derived(fotos[index]);
	// Nach dem Löschen rückt das nächste nach, beim letzten das davor.
	$effect(() => {
		if (index > 0 && index >= fotos.length) index = Math.max(0, fotos.length - 1);
		if (offen && !fotos.length) offen = false;
	});

	$effect(() => {
		if (!dialog) return;
		if (offen && !dialog.open) dialog.showModal();
		else if (!offen && dialog.open) dialog.close();
	});
	// Das aktuelle Vorschaubild im Streifen sichtbar halten.
	$effect(() => {
		const aktiv = streifen?.querySelector<HTMLElement>(`[data-nr="${index}"]`);
		aktiv?.scrollIntoView({ block: 'nearest', inline: 'center' });
	});

	function gehe(d: number) {
		index = (index + d + fotos.length) % fotos.length;
	}
	function taste(e: KeyboardEvent) {
		// Im Video springen die Pfeiltasten ein paar Sekunden weiter.
		if (e.target instanceof HTMLVideoElement) return;
		if (e.key === 'ArrowRight') gehe(1);
		else if (e.key === 'ArrowLeft') gehe(-1);
	}
	let startX: number | null = null;
	function runter(e: PointerEvent) {
		startX = e.clientX;
	}
	function hoch(e: PointerEvent) {
		if (startX === null) return;
		const dx = e.clientX - startX;
		startX = null;
		if (Math.abs(dx) > 50) gehe(dx < 0 ? 1 : -1);
	}
</script>

<dialog
	bind:this={dialog}
	class="betrachter"
	aria-label="Fotos: {titel}"
	onclose={() => (offen = false)}
	onkeydown={taste}
>
	{#if foto}
		<div class="oben">
			<p class="stand" aria-live="polite">{index + 1} von {fotos.length}</p>
			{#if werkzeuge}<div class="werkzeuge">{@render werkzeuge(index)}</div>{/if}
			<button
				type="button"
				class="rund"
				aria-label="Bildbetrachter schließen"
				onclick={() => (offen = false)}
			>
				<Icon name="x" groesse={24} />
			</button>
		</div>

		<div class="mitte" onpointerdown={runter} onpointerup={hoch} role="presentation">
			<button
				type="button"
				class="rund pfeil"
				aria-label="Vorheriges Foto"
				onclick={() => gehe(-1)}
				disabled={fotos.length < 2}
			>
				<Icon name="chevron-left" groesse={24} />
			</button>
			<div class="rahmen">
				{#key index}
					{#if foto.film}
						<!-- svelte-ignore a11y_media_has_caption -->
						<video
							class="bild"
							src={foto.film.src}
							poster={fotoUrl(foto.src)}
							aria-label={foto.text ?? `Video ${index + 1} aus „${titel}“`}
							controls
							playsinline
							preload="metadata"
							onpointerdown={(e) => e.stopPropagation()}
						></video>
					{:else}
						<img
							class="bild"
							src={fotoUrl(foto.src)}
							alt={foto.text ?? `Foto ${index + 1} aus „${titel}“`}
							width={foto.breite}
							height={foto.hoehe}
							style:--b="{foto.breite}px"
							style:--h="{foto.hoehe}px"
							draggable="false"
						/>
					{/if}
				{/key}
			</div>
			<button
				type="button"
				class="rund pfeil"
				aria-label="Nächstes Foto"
				onclick={() => gehe(1)}
				disabled={fotos.length < 2}
			>
				<Icon name="chevron-right" groesse={24} />
			</button>
		</div>

		<p class="text">{foto.text ?? ''}</p>

		{#if fotos.length > 1}
			<div class="streifen" bind:this={streifen}>
				{#each fotos as f, i (i)}
					<button
						type="button"
						class={['mini', { an: i === index }]}
						data-nr={i}
						aria-label="Foto {i + 1}"
						aria-current={i === index ? 'true' : undefined}
						onclick={() => (index = i)}
					>
						<img src={fotoUrl(f.klein ?? f.src)} alt="" loading="lazy" />
					</button>
				{/each}
			</div>
		{/if}
	{/if}
</dialog>

<style>
	/* An allen Rändern verankert statt 100vw, sonst zählt der Scrollbalken mit. */
	.betrachter {
		position: fixed;
		inset: 0;
		width: auto;
		height: auto;
		max-width: none;
		max-height: none;
		margin: 0;
		overflow: hidden;
		padding: max(var(--abstand-3), env(safe-area-inset-top)) var(--abstand-3)
			max(var(--abstand-3), env(safe-area-inset-bottom));
		border: 0;
		background: #0d1718;
		color: #e8f0f0;
		box-sizing: border-box;
	}
	.betrachter[open] {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto auto;
		gap: var(--abstand-2);
	}
	.betrachter::backdrop {
		background: #0d1718;
	}
	.oben {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.werkzeuge {
		display: flex;
		gap: var(--abstand-2);
		margin-left: auto;
		margin-right: var(--abstand-2);
	}
	.stand {
		margin: 0;
		font-size: var(--text-mittel);
		color: #d6e3e3;
		font-variant-numeric: tabular-nums;
	}
	.rund {
		width: 48px;
		height: 48px;
		flex: none;
		border-radius: 50%;
		border: 0;
		display: grid;
		place-items: center;
		background: rgb(255 255 255 / 0.1);
		color: #fff;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.rund:hover:not(:disabled) {
		background: rgb(255 255 255 / 0.2);
	}
	.rund:disabled {
		opacity: 0.3;
		cursor: default;
	}
	.rund:focus-visible,
	.mini:focus-visible {
		outline: 3px solid var(--farbe-gelb);
		outline-offset: 2px;
	}
	.mitte {
		display: grid;
		grid-template-columns: 48px minmax(0, 1fr) 48px;
		gap: var(--abstand-2);
		align-items: center;
		min-height: 0;
		touch-action: pan-y;
	}
	/* Absolut gelegt, damit große Fotos den Rahmen nicht aufziehen (min-height: auto). */
	.rahmen {
		position: relative;
		align-self: stretch;
		min-height: 0;
	}
	/*
	 * Jedes Format ganz zeigen (`contain`); kleine Bilder höchstens doppelt so
	 * groß, damit sie nicht verschwimmen.
	 */
	.bild {
		position: absolute;
		inset: 0;
		margin: auto;
		display: block;
		width: 100%;
		height: 100%;
		max-width: calc(var(--b) * 2);
		max-height: calc(var(--h) * 2);
		object-fit: contain;
		view-transition-name: foto;
		user-select: none;
	}
	@media (prefers-reduced-motion: no-preference) {
		.bild {
			animation: bild-rein 0.25s ease-out;
		}
	}
	@keyframes bild-rein {
		from {
			opacity: 0;
		}
	}
	.text {
		margin: 0;
		min-height: 1.4em;
		text-align: center;
		font-size: 1rem;
	}
	.streifen {
		display: flex;
		gap: 6px;
		overflow-x: auto;
		padding: 4px 2px;
		justify-content: safe center;
	}
	.mini {
		flex: none;
		width: 56px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: 6px;
		overflow: hidden;
		background: none;
		opacity: 0.45;
		cursor: pointer;
		transition: opacity 0.15s;
	}
	.mini:hover,
	.mini.an {
		opacity: 1;
	}
	.mini.an {
		box-shadow: 0 0 0 2px #fff;
	}
	.mini img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	@media (max-width: 559px) {
		.mitte {
			grid-template-columns: minmax(0, 1fr);
		}
		.pfeil {
			display: none;
		}
	}
</style>
