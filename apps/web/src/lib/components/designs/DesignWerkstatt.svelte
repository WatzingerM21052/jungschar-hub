<script lang="ts">
	import { designSicht } from '#lib/demo/bereich.svelte.ts';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import DesignSkizze from '#lib/components/designs/DesignSkizze.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import { passBewegung, passBewegungSetzen } from '#lib/pass/bewegung.svelte.ts';
	import {
		DESIGNS,
		design,
		designAngepasst,
		designSeitenFuerMich,
		designSetzen,
		designsAufStandard,
		type DesignSeite
	} from '#lib/darstellung/designs.svelte.ts';

	/*
	 * Design-Werkstatt (User 6.12.): alle wählbaren Entwürfe in einem Dialog
	 * statt einer langen Liste. Links die Bereiche (am Handy als erster
	 * Schritt), rechts die Bühne mit großer, bewegter Skizze der gewählten
	 * Variante und darunter die Varianten als Karten. Die Wahl gilt sofort.
	 * Bewegung nur in Skizzen und Deko, nie auf Klickzielen (keine
	 * transform-Hover); bei „weniger Bewegung“ steht alles still.
	 */
	let { offen = $bindable(false) }: { offen?: boolean } = $props();

	let dialog = $state<HTMLDialogElement>();
	const uid = $props.id();

	const seiten = $derived(designSeitenFuerMich(designSicht()));
	let aktiv = $state<DesignSeite | null>(null);
	const seite = $derived(aktiv && seiten.includes(aktiv) ? aktiv : seiten[0]);
	/** Handy: erst die Liste, dann ein Bereich. */
	let schritt = $state<'liste' | 'bereich'>('liste');
	const angepasst = $derived(seiten.filter((s) => designAngepasst(s)).length);
	const eintrag = $derived(DESIGNS[seite]);
	const gewaehlt = $derived(design(seite));
	const variante = $derived(eintrag.varianten.find((v) => v.id === gewaehlt)!);

	$effect(() => {
		if (!dialog) return;
		if (offen && !dialog.open) {
			schritt = 'liste';
			dialog.showModal();
		}
		if (!offen && dialog.open) dialog.close();
	});

	function bereichWaehlen(s: DesignSeite) {
		aktiv = s;
		schritt = 'bereich';
		// Am Handy springt der Fokus auf den Titel des Bereichs.
		queueMicrotask(() => document.getElementById(`${uid}-titel-bereich`)?.focus());
	}

	function zurueck() {
		schritt = 'liste';
		queueMicrotask(() => document.getElementById(`${uid}-b-${seite}`)?.focus());
	}

	const nameVon = (s: DesignSeite) =>
		DESIGNS[s].varianten.find((v) => v.id === design(s))?.name ?? '';
</script>

<dialog
	bind:this={dialog}
	class="werkstatt"
	data-schritt={schritt}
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
			<svg
				class="kopf-szene"
				viewBox="0 0 600 120"
				preserveAspectRatio="xMidYMax slice"
				aria-hidden="true"
			>
				<circle class="k-sonne" cx="500" cy="38" r="20" />
				<g class="k-wolke w1"
					><ellipse cx="120" cy="34" rx="34" ry="11" /><ellipse
						cx="140"
						cy="27"
						rx="20"
						ry="11"
					/></g
				>
				<g class="k-wolke w2"
					><ellipse cx="360" cy="24" rx="28" ry="9" /><ellipse cx="376" cy="18" rx="16" ry="9" /></g
				>
				<path class="k-huegel1" d="M0 96 Q120 58 250 86 T600 70 V120 H0 Z" />
				<path class="k-huegel2" d="M0 108 Q200 82 380 104 T600 100 V120 H0 Z" />
				<g class="k-pinsel">
					<path class="k-spur" d="M40 112 C 140 90, 220 118, 320 100 S 480 92, 560 108" />
				</g>
			</svg>
			<div class="kopf-text">
				<span class="kachel"><Icon name="sparkles" groesse={24} /></span>
				<div>
					<h2 id="{uid}-titel">Designs gestalten</h2>
					<p>Such dir für jeden Bereich aus, wie er aussieht. Gilt für dieses Gerät.</p>
				</div>
			</div>
			<button type="button" class="zu" aria-label="Schließen" onclick={() => (offen = false)}>
				<Icon name="x" groesse={20} />
			</button>
		</header>

		<div class="koerper">
			<nav class="bereiche" aria-label="Bereiche">
				<p class="zaehler" aria-live="polite">
					{angepasst === 0 ? 'Alles im Standard' : `${angepasst} von ${seiten.length} angepasst`}
				</p>
				<ul>
					{#each seiten as s (s)}
						<li>
							<button
								type="button"
								id="{uid}-b-{s}"
								class="bereich"
								class:aktiv={s === seite}
								aria-current={s === seite ? 'true' : undefined}
								onclick={() => bereichWaehlen(s)}
							>
								<span class="mini" aria-hidden="true">
									<DesignSkizze schluessel="{s}:{design(s)}" klein />
								</span>
								<span class="b-text">
									<strong><Icon name={DESIGNS[s].icon} groesse={16} />{DESIGNS[s].titel}</strong>
									<span>{nameVon(s)}</span>
								</span>
								{#if designAngepasst(s)}<span class="angepasst" title="angepasst"></span>{/if}
								<span class="weiter" aria-hidden="true"
									><Icon name="chevron-right" groesse={18} /></span
								>
							</button>
						</li>
					{/each}
				</ul>
			</nav>

			<section class="buehne" aria-labelledby="{uid}-titel-bereich">
				<div class="buehne-kopf">
					<button type="button" class="zurueck" onclick={zurueck}>
						<Icon name="chevron-left" groesse={18} />Alle Bereiche
					</button>
					<h3 id="{uid}-titel-bereich" tabindex="-1">
						<Icon name={eintrag.icon} groesse={20} />{eintrag.titel}
					</h3>
					<a class="ansehen" href={resolve(eintrag.pfad as '/')} onclick={() => (offen = false)}>
						Auf der Seite ansehen<Icon name="arrow-right" groesse={16} />
					</a>
				</div>

				<div class="vorschau">
					{#key `${seite}:${gewaehlt}`}
						<div class="vorschau-bild">
							<DesignSkizze schluessel="{seite}:{gewaehlt}" />
						</div>
					{/key}
					<span class="vorschau-name" aria-live="polite">
						<Icon name="sparkles" groesse={14} />{variante.name}
					</span>
				</div>

				<div class="varianten" role="radiogroup" aria-labelledby="{uid}-titel-bereich">
					{#each eintrag.varianten as v (v.id)}
						{@const an = v.id === gewaehlt}
						<label class="variante" class:an>
							<input
								type="radio"
								name="{uid}-{seite}"
								value={v.id}
								checked={an}
								onchange={() => designSetzen(seite, v.id as never)}
							/>
							<span class="v-bild" aria-hidden="true">
								<DesignSkizze schluessel="{seite}:{v.id}" klein />
							</span>
							<span class="v-text">
								<strong>{v.name}</strong>
								{#if v.id === eintrag.standard}<span class="standard">Standard</span>{/if}
								<span class="v-beschreibung">{v.text}</span>
							</span>
							<span class="haken" aria-hidden="true">
								<svg viewBox="0 0 24 24" width="22" height="22">
									<circle cx="12" cy="12" r="11" />
									<path d="M7 12.5l3.2 3.2L17 9" />
								</svg>
							</span>
						</label>
					{/each}
				</div>
				<!-- Zusatz zur Variante (User 12.12.): Bewegung im Pass-Heft, Standard aus. -->
				{#if seite === 'pass' && gewaehlt === 'heft'}
					<div class="zusatz">
						<Schalter
							id="{uid}-pass-bewegung"
							label="Animationen im Pass-Heft"
							beschreibung="Blätter, Blüten oder Schnee wehen herab und bleiben am Heft liegen, Seiten blättern sich um"
							bind:an={() => passBewegung(), (v) => passBewegungSetzen(v)}
						/>
					</div>
				{/if}
			</section>
		</div>

		<footer class="fuss">
			<button
				type="button"
				class="leise"
				disabled={angepasst === 0}
				onclick={() => designsAufStandard(seiten)}
			>
				<Icon name="history" groesse={18} />Alles auf Standard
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
		height: min(720px, calc(100dvh - 32px));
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

	/* Kopf mit kleiner Landschaft: Wolken ziehen, ein Pinselstrich malt sich. */
	.kopf {
		position: relative;
		min-height: 112px;
		padding: var(--abstand-4) 64px var(--abstand-4) var(--abstand-5);
		background: linear-gradient(180deg, #d7ecee, #eef6f1);
		overflow: hidden;
		display: flex;
		align-items: center;
	}
	.kopf-szene {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.k-sonne {
		fill: #f7c948;
	}
	.k-wolke ellipse {
		fill: rgba(255, 255, 255, 0.92);
	}
	.k-huegel1 {
		fill: #a9d1a2;
	}
	.k-huegel2 {
		fill: #78b083;
	}
	.k-spur {
		fill: none;
		stroke: var(--farbe-ocker);
		stroke-width: 4;
		stroke-linecap: round;
		stroke-dasharray: 700;
		stroke-dashoffset: 0;
		opacity: 0.55;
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
		color: #16343a;
	}
	.kopf p {
		margin: 4px 0 0;
		font-size: var(--text-mittel);
		color: #3c5559;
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
		background: rgba(255, 255, 255, 0.85);
		color: var(--text);
		cursor: pointer;
	}
	.zu:hover {
		background: #fff;
	}

	.koerper {
		display: grid;
		grid-template-columns: 300px minmax(0, 1fr);
		min-height: 0;
	}

	/* Bereiche */
	.bereiche {
		min-height: 0;
		overflow-y: auto;
		padding: var(--abstand-3);
		border-right: 1px solid var(--farbe-linie);
		background: color-mix(in srgb, var(--flaeche-zart) 45%, var(--flaeche));
	}
	.zaehler {
		margin: var(--abstand-1) var(--abstand-2) var(--abstand-3);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.bereiche ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.bereich {
		position: relative;
		width: 100%;
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3);
		padding: 8px 10px 8px 8px;
		border: 2px solid transparent;
		border-radius: 16px;
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			background 0.15s ease;
	}
	.bereich:hover {
		border-color: color-mix(in srgb, var(--akzent) 40%, transparent);
	}
	.bereich.aktiv {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.bereich:focus-visible,
	.variante:has(input:focus-visible),
	.zu:focus-visible,
	.zurueck:focus-visible,
	.ansehen:focus-visible,
	.fuss button:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.mini {
		width: 64px;
		height: 40px;
		border-radius: 8px;
		overflow: hidden;
		box-shadow: inset 0 0 0 1px var(--farbe-linie);
	}
	.b-text {
		display: grid;
		gap: 1px;
		min-width: 0;
	}
	.b-text strong {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 15px;
	}
	.b-text strong :global(svg) {
		color: var(--akzent);
	}
	.b-text span {
		font-size: 13px;
		color: var(--text-leise);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.angepasst {
		position: absolute;
		top: 6px;
		left: 6px;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--farbe-ocker);
		box-shadow: 0 0 0 2px var(--flaeche);
	}
	.weiter {
		display: none;
		color: var(--akzent);
	}

	/* Bühne */
	.buehne {
		min-height: 0;
		overflow-y: auto;
		padding: var(--abstand-4) var(--abstand-5) var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
	}
	.buehne-kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2) var(--abstand-3);
	}
	.zurueck {
		display: none;
		align-items: center;
		gap: 4px;
		padding: 6px 10px 6px 4px;
		border: none;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.buehne h3 {
		margin: 0;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
	}
	.buehne h3 :global(svg) {
		color: var(--akzent);
	}
	.buehne h3:focus {
		outline: none;
	}
	.ansehen {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--akzent);
		text-decoration: none;
	}
	.ansehen:hover {
		text-decoration: underline;
	}
	.vorschau {
		position: relative;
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
		grid-area: 1 / 1;
		aspect-ratio: 16 / 10;
		max-height: 340px;
		width: 100%;
		border-radius: 14px;
		overflow: hidden;
		background: var(--flaeche);
		box-shadow:
			0 18px 34px rgba(21, 40, 42, 0.16),
			0 0 0 1px var(--farbe-linie);
	}
	.vorschau-name {
		position: absolute;
		left: 26px;
		bottom: 24px;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 6px 12px;
		border-radius: var(--radius-pille);
		background: rgba(22, 52, 58, 0.86);
		color: #fff;
		font-size: var(--text-klein);
		font-weight: 700;
	}

	.varianten {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr));
		gap: var(--abstand-3);
	}
	.variante {
		position: relative;
		display: grid;
		grid-template-rows: auto 1fr;
		gap: 10px;
		padding: 10px;
		border: 2px solid var(--farbe-linie);
		border-radius: 18px;
		background: var(--flaeche);
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			background 0.15s ease,
			box-shadow 0.2s ease;
	}
	.variante:hover {
		border-color: color-mix(in srgb, var(--akzent) 45%, var(--farbe-linie));
	}
	.variante.an {
		border-color: var(--akzent);
		background: color-mix(in srgb, var(--akzent-hell) 60%, var(--flaeche));
		box-shadow: 0 10px 22px color-mix(in srgb, var(--akzent) 18%, transparent);
	}
	.variante input {
		position: absolute;
		opacity: 0;
		width: 1px;
		height: 1px;
	}
	.v-bild {
		aspect-ratio: 16 / 10;
		border-radius: 10px;
		overflow: hidden;
		box-shadow: inset 0 0 0 1px var(--farbe-linie);
	}
	.v-text {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 8px;
		padding-right: 26px;
	}
	.v-text strong {
		font-size: 15px;
	}
	.standard {
		padding: 1px 8px;
		border-radius: var(--radius-pille);
		/* Sichtbare Fläche: Auf Weiß wirkte die Marke sonst nur eingerückt. */
		background: var(--akzent-hell);
		color: var(--akzent-dunkel, var(--akzent));
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.v-beschreibung {
		flex-basis: 100%;
		font-size: var(--text-klein);
		line-height: 1.4;
		color: var(--text-leise);
	}
	.haken {
		position: absolute;
		right: 10px;
		bottom: 10px;
		width: 22px;
		height: 22px;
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
		stroke: #fff;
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
		color: var(--akzent-text, #fff);
		padding: 0 28px;
	}
	.fertig:hover {
		background: var(--akzent-dunkel, var(--akzent));
	}

	/* Breit: Vorschau links groß, Varianten rechts untereinander. */
	@media (min-width: 900px) {
		.buehne {
			display: grid;
			grid-template-columns: minmax(0, 1fr) 236px;
			grid-template-rows: auto minmax(0, 1fr);
			align-content: start;
		}
		.buehne-kopf {
			grid-column: 1 / -1;
		}
		.vorschau {
			align-self: start;
		}
		.varianten {
			grid-template-columns: minmax(0, 1fr);
			align-content: start;
			gap: var(--abstand-2);
		}
		.buehne {
			grid-template-columns: minmax(0, 1fr) 280px;
		}
		.variante {
			grid-template-columns: 92px minmax(0, 1fr);
			grid-template-rows: auto;
			align-items: center;
			padding: 8px;
		}
		.v-text {
			padding-right: 22px;
		}
		.v-beschreibung {
			font-size: var(--text-klein);
		}
		.haken {
			top: 8px;
			bottom: auto;
			right: 8px;
		}
	}

	/* Handy: Vollbild, erst Bereiche, dann ein Bereich. */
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
			min-height: 96px;
			padding: var(--abstand-3) 60px var(--abstand-3) var(--abstand-4);
		}
		.kopf h2 {
			font-size: 23px;
		}
		.kopf p {
			font-size: var(--text-klein);
		}
		.kachel {
			display: none;
		}
		.koerper {
			grid-template-columns: minmax(0, 1fr);
		}
		.bereiche {
			border-right: none;
			background: var(--flaeche);
		}
		[data-schritt='bereich'] .bereiche,
		[data-schritt='liste'] .buehne {
			display: none;
		}
		.bereich {
			border-color: var(--farbe-linie);
			grid-template-columns: 76px minmax(0, 1fr) auto;
		}
		.bereich.aktiv {
			border-color: var(--farbe-linie);
			background: var(--flaeche);
		}
		.mini {
			width: 76px;
			height: 48px;
		}
		.weiter {
			display: flex;
		}
		.zurueck {
			display: inline-flex;
			flex-basis: 100%;
			justify-content: flex-start;
			width: fit-content;
		}
		.buehne {
			padding: var(--abstand-3) var(--abstand-4) var(--abstand-4);
		}
		.vorschau {
			padding: 8px;
			border-radius: 16px;
		}
		.vorschau-name {
			left: 16px;
			bottom: 16px;
		}
		.varianten {
			grid-template-columns: minmax(0, 1fr);
		}
		.variante {
			grid-template-columns: 112px minmax(0, 1fr);
			grid-template-rows: auto;
			align-items: center;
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
		.w1 {
			animation: ziehen 26s linear infinite;
		}
		.w2 {
			animation: ziehen 34s linear infinite;
			animation-delay: -12s;
		}
		.k-spur {
			animation: malen 1.6s 0.2s cubic-bezier(0.4, 0, 0.2, 1) both;
		}
		.k-sonne {
			animation: leuchten 4s ease-in-out infinite;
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
	@keyframes ziehen {
		from {
			translate: -160px 0;
		}
		to {
			translate: 640px 0;
		}
	}
	@keyframes malen {
		from {
			stroke-dashoffset: 700;
		}
	}
	@keyframes leuchten {
		50% {
			opacity: 0.8;
		}
	}
	.zusatz {
		margin-top: var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--farbe-flaeche, #fff);
	}
</style>
