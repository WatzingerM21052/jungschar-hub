<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import ThemeVorschau from '#lib/components/designs/ThemeVorschau.svelte';
	import {
		STANDARD_THEME,
		THEMES,
		theme,
		themeEintrag,
		themeSetzen,
		type ThemeId
	} from '#lib/darstellung/themes.svelte.ts';

	/*
	 * Themes-Editor (User 6.12.: „genauso mit so einem Designeditor“): alle
	 * Farbkleider in einem Dialog wie die Design-Werkstatt. Links die Themes
	 * mit Farbmuster, rechts die große Live-Vorschau und die Beschreibung. Die
	 * Wahl gilt sofort für die ganze App (auch hinter dem Dialog) und für
	 * dieses Gerät. Am Handy steht die Vorschau oben, die Liste darunter.
	 * Keine Bewegung auf Klickzielen; bei „weniger Bewegung“ steht alles still.
	 */
	let { offen = $bindable(false) }: { offen?: boolean } = $props();

	let dialog = $state<HTMLDialogElement>();
	const uid = $props.id();

	const gewaehlt = $derived(theme());
	const eintrag = $derived(themeEintrag(gewaehlt));
	const gruppen = [
		{ id: 'favorit', titel: 'Favoriten' },
		{ id: 'ruhig', titel: 'Ruhig und gut lesbar' },
		{ id: 'neu', titel: 'Mit eigener Stimmung' }
	] as const;

	$effect(() => {
		if (!dialog) return;
		if (offen && !dialog.open) dialog.showModal();
		if (!offen && dialog.open) dialog.close();
	});

	function waehlen(id: ThemeId) {
		themeSetzen(id);
	}
</script>

<dialog
	bind:this={dialog}
	class="werkstatt"
	aria-labelledby="{uid}-titel"
	onclose={() => {
		if (!dialog?.open) offen = false;
	}}
	onclick={(e) => {
		if (e.target === dialog) offen = false;
	}}
>
	<div class="rahmen">
		<header class="kopf">
			<span class="kopf-baender" aria-hidden="true">
				{#each THEMES as t (t.id)}
					<i style="--a:{t.muster[0]};--b:{t.muster[1]};--c:{t.muster[2]}"></i>
				{/each}
			</span>
			<div class="kopf-text">
				<span class="kachel"><Icon name="palette" groesse={24} /></span>
				<div>
					<h2 id="{uid}-titel">Themes</h2>
					<p>Das Farbkleid der ganzen App. Gilt sofort und für dieses Gerät.</p>
				</div>
			</div>
			<button type="button" class="zu" aria-label="Schließen" onclick={() => (offen = false)}>
				<Icon name="x" groesse={20} />
			</button>
		</header>

		<div class="koerper">
			<section class="buehne" aria-labelledby="{uid}-name">
				<div class="vorschau">
					{#key gewaehlt}
						<div class="vorschau-bild">
							<ThemeVorschau id={gewaehlt} />
						</div>
					{/key}
				</div>
				<div class="beschreibung">
					<h3 id="{uid}-name" aria-live="polite">
						{eintrag.name}
						{#if gewaehlt === STANDARD_THEME}<span class="marke">Standard</span>{/if}
					</h3>
					<p>{eintrag.text}</p>
				</div>
			</section>

			<div class="themes" role="radiogroup" aria-labelledby="{uid}-titel">
				{#each gruppen as g (g.id)}
					<p class="gruppe" id="{uid}-g-{g.id}">{g.titel}</p>
					{#each THEMES.filter((t) => t.gruppe === g.id) as t (t.id)}
						{@const an = t.id === gewaehlt}
						<label class="theme" class:an>
							<input
								type="radio"
								name="{uid}-theme"
								value={t.id}
								checked={an}
								onchange={() => waehlen(t.id)}
							/>
							<span class="muster" aria-hidden="true">
								{#each t.muster as farbe, i (i)}<i style="background:{farbe}"></i>{/each}
							</span>
							<span class="t-text">
								<strong>{t.name}</strong>
								<span>{t.kurz}</span>
							</span>
							<span class="haken" aria-hidden="true">
								<svg viewBox="0 0 24 24" width="22" height="22">
									<circle cx="12" cy="12" r="11" />
									<path d="M7 12.5l3.2 3.2L17 9" />
								</svg>
							</span>
						</label>
					{/each}
				{/each}
			</div>
		</div>

		<footer class="fuss">
			<button
				type="button"
				class="leise"
				disabled={gewaehlt === STANDARD_THEME}
				onclick={() => themeSetzen(STANDARD_THEME)}
			>
				<Icon name="history" groesse={18} />Zurück zu Wald
			</button>
			<button type="button" class="fertig" onclick={() => (offen = false)}>Fertig</button>
		</footer>
	</div>
</dialog>

<style>
	.werkstatt {
		border: none;
		padding: 0;
		width: min(1040px, calc(100vw - 32px));
		max-width: calc(100vw - 32px);
		height: min(700px, calc(100dvh - 32px));
		max-height: calc(100dvh - 32px);
		border-radius: 28px;
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
		overflow: hidden;
	}
	.werkstatt::backdrop {
		background: rgba(11, 40, 42, 0.5);
		backdrop-filter: blur(3px);
	}
	.rahmen {
		height: 100%;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
	}

	/* Kopf: Stoffbänder, eins je Theme, in den Farben des Musters. */
	.kopf {
		position: relative;
		min-height: 104px;
		padding: var(--abstand-4) 64px var(--abstand-4) var(--abstand-5);
		background: color-mix(in srgb, var(--akzent-hell) 70%, var(--flaeche));
		overflow: hidden;
		display: flex;
		align-items: center;
	}
	.kopf-baender {
		position: absolute;
		top: 0;
		right: 56px;
		bottom: 0;
		display: flex;
		gap: 6px;
		align-items: flex-start;
	}
	.kopf-baender i {
		width: 16px;
		height: calc(46px + var(--h, 0px));
		border-radius: 0 0 8px 8px;
		background: linear-gradient(var(--a) 0 60%, var(--b) 60% 85%, var(--c) 85%);
		box-shadow: 0 4px 10px rgba(21, 40, 42, 0.12);
	}
	.kopf-baender i:nth-child(odd) {
		--h: 18px;
	}
	.kopf-baender i:nth-child(3n) {
		--h: 30px;
	}
	.kopf-text {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
	}
	.kachel {
		flex: none;
		width: 46px;
		height: 46px;
		display: grid;
		place-items: center;
		border-radius: 14px;
		background: var(--flaeche);
		color: var(--akzent);
		box-shadow: 0 6px 14px rgba(21, 40, 42, 0.12);
	}
	.kopf h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 28px;
		line-height: 1.1;
	}
	.kopf p {
		margin: 4px 0 0;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.zu {
		position: absolute;
		top: 14px;
		right: 14px;
		width: 40px;
		height: 40px;
		display: grid;
		place-items: center;
		border: none;
		border-radius: 50%;
		background: var(--flaeche);
		color: var(--text);
		cursor: pointer;
	}

	.koerper {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 320px;
		min-height: 0;
	}

	/* Bühne: große Live-Vorschau, darunter Name und Beschreibung. */
	.buehne {
		min-height: 0;
		overflow-y: auto;
		padding: var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
	}
	.vorschau {
		display: grid;
		border-radius: 22px;
		padding: 14px;
		background:
			radial-gradient(circle at 20% 0%, rgba(255, 255, 255, 0.7), transparent 60%),
			linear-gradient(
				160deg,
				var(--flaeche-zart),
				color-mix(in srgb, var(--farbe-ocker) 14%, var(--flaeche))
			);
		box-shadow: inset 0 0 0 1px var(--farbe-linie);
	}
	.vorschau-bild {
		aspect-ratio: 16 / 10;
		max-height: 380px;
		width: 100%;
		border-radius: 14px;
		overflow: hidden;
		box-shadow:
			0 18px 34px rgba(21, 40, 42, 0.16),
			0 0 0 1px var(--farbe-linie);
	}
	.beschreibung h3 {
		margin: 0;
		display: flex;
		align-items: center;
		gap: 10px;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 26px;
		line-height: 1.15;
	}
	.marke {
		padding: 2px 9px;
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--farbe-petrol-900);
		font-family: var(--schrift-text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.beschreibung p {
		margin: 6px 0 0;
		max-width: 60ch;
		color: var(--text-leise);
		line-height: 1.5;
	}

	/* Liste der Themes */
	.themes {
		min-height: 0;
		overflow-y: auto;
		padding: var(--abstand-3);
		border-left: 1px solid var(--farbe-linie);
		background: color-mix(in srgb, var(--flaeche-zart) 45%, var(--flaeche));
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.gruppe {
		margin: var(--abstand-2) var(--abstand-2) 0;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.gruppe:first-child {
		margin-top: var(--abstand-1);
	}
	.theme {
		position: relative;
		display: grid;
		grid-template-columns: 56px minmax(0, 1fr) 22px;
		align-items: center;
		gap: var(--abstand-3);
		padding: 8px 10px 8px 8px;
		border: 2px solid transparent;
		border-radius: 16px;
		background: var(--flaeche);
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			background 0.15s ease;
	}
	.theme:hover {
		border-color: color-mix(in srgb, var(--akzent) 40%, transparent);
	}
	.theme.an {
		border-color: var(--akzent);
		background: color-mix(in srgb, var(--akzent-hell) 60%, var(--flaeche));
	}
	.theme input {
		position: absolute;
		opacity: 0;
		width: 1px;
		height: 1px;
	}
	.theme:has(input:focus-visible),
	.zu:focus-visible,
	.fuss button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.muster {
		width: 56px;
		height: 42px;
		border-radius: 10px;
		overflow: hidden;
		display: grid;
		grid-template-columns: 1fr 1fr;
		grid-template-rows: 1fr 1fr;
		border: 1px solid rgba(21, 40, 42, 0.16);
	}
	.muster i:first-child {
		grid-row: span 2;
	}
	.muster i:nth-child(4) {
		display: none;
	}
	.t-text {
		display: grid;
		gap: 1px;
		min-width: 0;
	}
	.t-text strong {
		font-size: 15px;
	}
	.t-text span {
		font-size: 13px;
		color: var(--text-leise);
	}
	.haken circle {
		fill: none;
		stroke: var(--farbe-linie);
		stroke-width: 1.5;
		transition:
			fill 0.2s ease,
			stroke 0.2s ease;
	}
	.haken path {
		fill: none;
		stroke: var(--akzent-text);
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 16;
		stroke-dashoffset: 16;
	}
	.an .haken circle {
		fill: var(--akzent);
		stroke: var(--akzent);
	}
	.an .haken path {
		stroke-dashoffset: 0;
	}

	.fuss {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-5);
		border-top: 1px solid var(--farbe-linie);
		background: var(--flaeche);
	}
	.fuss button {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 18px;
		border-radius: var(--radius-pille);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.leise {
		border: 1px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
	}
	.leise:hover:not(:disabled) {
		border-color: var(--akzent);
	}
	.leise:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.fertig {
		border: none;
		background: var(--akzent);
		color: var(--akzent-text);
		padding: 0 28px;
	}
	.fertig:hover {
		background: var(--akzent-dunkel);
	}

	/* Handy: Vollbild, Vorschau oben, Liste darunter; alles scrollt gemeinsam. */
	@media (max-width: 719px) {
		.werkstatt {
			inset: 0;
			margin: 0;
			width: 100%;
			max-width: 100%;
			height: 100%;
			max-height: 100%;
			border-radius: 0;
		}
		.kopf {
			min-height: 92px;
			padding: var(--abstand-3) 60px var(--abstand-3) var(--abstand-4);
		}
		.kopf h2 {
			font-size: 23px;
		}
		.kopf p {
			font-size: var(--text-klein);
		}
		.kachel,
		.kopf-baender {
			display: none;
		}
		.koerper {
			grid-template-columns: minmax(0, 1fr);
			overflow-y: auto;
		}
		.buehne,
		.themes {
			overflow: visible;
		}
		.buehne {
			padding: var(--abstand-3) var(--abstand-4) 0;
			gap: var(--abstand-3);
		}
		.vorschau {
			padding: 8px;
			border-radius: 16px;
		}
		.beschreibung h3 {
			font-size: var(--text-h2);
		}
		.beschreibung p {
			font-size: var(--text-mittel);
		}
		.themes {
			border-left: none;
			background: var(--flaeche);
			padding: var(--abstand-2) var(--abstand-4) var(--abstand-4);
		}
		.theme {
			border-color: var(--farbe-linie);
		}
		.fuss {
			padding: var(--abstand-2) var(--abstand-4);
		}
		.fuss .leise {
			padding: 0 12px;
			font-size: var(--text-mittel);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.werkstatt[open] {
			animation: werkstatt-auf 0.22s ease-out;
		}
		.vorschau-bild {
			animation: einblenden 0.35s ease-out;
		}
		.kopf-baender i {
			animation: baender 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both;
		}
		.kopf-baender i:nth-child(2n) {
			animation-delay: 0.06s;
		}
		.kopf-baender i:nth-child(3n) {
			animation-delay: 0.12s;
		}
		.haken path {
			transition: stroke-dashoffset 0.3s 0.05s ease-out;
		}
	}
	@keyframes werkstatt-auf {
		from {
			opacity: 0;
		}
	}
	@keyframes einblenden {
		from {
			opacity: 0;
		}
	}
	@keyframes baender {
		from {
			translate: 0 -100%;
		}
	}
	/* Im Dunkeln wird die Fläche dunkel; die feste Rohfarbe wäre dort unlesbar (Kontrast-Scan 11.12.). */
	:global(:root[data-modus='dunkel']) .marke {
		color: var(--text-stark);
	}
</style>
