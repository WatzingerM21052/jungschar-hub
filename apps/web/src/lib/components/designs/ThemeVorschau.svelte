<script lang="ts">
	import { PFARRE_KURZ } from '#lib/ort.ts';
	import type { ThemeId } from '#lib/darstellung/themes.svelte.ts';

	/*
	 * Live-Vorschau eines Themes (Themes-Editor 6.12.): eine kleine App mit
	 * Navigation, Gruß, Karte „Als Nächstes“ und Lager-Kachel. Sie trägt ihr
	 * eigenes `data-theme` und rechnet damit alle Farben, Schriften, Ecken und
	 * Erkennungszeichen aus `tokens.css`/`themes.css`, genau wie die App.
	 * Reine Deko: Für Vorleser zählt der Name des Themes daneben.
	 */
	let { id, klein = false }: { id: ThemeId; klein?: boolean } = $props();
</script>

<div class="tv-huelle" class:klein data-theme={id} aria-hidden="true">
	<div class="tv">
		<div class="tv-nav">
			<span class="tv-logo">Jungschar-Hub</span>
			<span class="tv-ort">{PFARRE_KURZ}</span>
			<span class="tv-punkt an">Start</span>
			<span class="tv-punkt">Kalender</span>
			<span class="tv-punkt">Aktivitäten</span>
			<span class="tv-punkt">Galerie</span>
		</div>
		<div class="tv-inhalt">
			<div class="tv-kopf">
				<span class="tv-datum">Sonntag, 6. Dezember</span>
				<span class="tv-gruss">Hallo, Familie Berger</span>
			</div>
			<div class="tv-reihe">
				<div class="tv-karte">
					<span class="tv-eti">Als Nächstes</span>
					<span class="tv-aufgabe"><i></i>Notfallkarte ausfüllen</span>
					<span class="tv-haupt">
						<small>Fr 11. · 16:00</small>
						<b>Gruppenstunde Füchse</b>
					</span>
					<span class="tv-knoepfe"
						><span class="tv-knopf">Zusagen</span><span class="tv-chip">Pfarrheim</span></span
					>
				</div>
				<div class="tv-kachel">
					<b>Lager 2027</b>
					<span class="tv-zahl">23<small>/40</small></span>
					<span class="tv-balken"><i></i></span>
				</div>
			</div>
		</div>
		<span class="tv-leiste">
			<span class="an">Start</span><span>Kalender</span><span>Menü</span>
		</span>
	</div>
</div>

<style>
	.tv-huelle {
		width: 100%;
		height: 100%;
		container-type: inline-size;
	}
	.tv {
		position: relative;
		display: grid;
		grid-template-columns: 30% minmax(0, 1fr);
		width: 100%;
		height: 100%;
		overflow: hidden;
		background-color: var(--hintergrund);
		color: var(--text);
		font-family: var(--schrift-text);
		font-size: 11px;
		line-height: 1.3;
	}
	/* Streifen oben (Kirchenjahr, Hofkirchen), sonst unsichtbar */
	.tv::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 3px;
		background: var(--streifen);
		z-index: 1;
	}
	.tv-nav {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 12px 8px;
		background: var(--leiste);
		color: var(--leiste-text);
		border-right: 1px solid var(--leiste-rand);
	}
	.tv-logo {
		font-family: var(--schrift-anzeige);
		font-size: 15px;
		line-height: 1.05;
		color: var(--leiste-stark);
		padding: 0 6px;
		text-transform: var(--ueberschrift-form);
	}
	.tv-ort {
		font-size: 8px;
		color: var(--leiste-leise);
		padding: 2px 6px 8px;
	}
	.tv-punkt {
		padding: 5px 6px;
		border-radius: var(--radius-knopf);
		font-weight: 500;
	}
	.tv-punkt.an {
		background: var(--leiste-aktiv);
		color: var(--leiste-aktiv-text);
		font-weight: 700;
	}
	.tv-inhalt {
		min-width: 0;
		padding: 14px 12px 12px;
		display: flex;
		flex-direction: column;
		gap: 9px;
		background-image: var(--muster-bild);
		background-size: var(--muster-groesse);
		background-repeat: var(--muster-wiederholung);
	}
	.tv-huelle[data-theme='alm'] .tv-inhalt {
		background-size: 100% 46px;
		background-position: 0 30px;
	}
	.tv-kopf {
		display: flex;
		flex-direction: column;
	}
	.tv-datum {
		font-size: 9px;
		color: var(--text-leise);
	}
	.tv-gruss {
		font-family: var(--schrift-anzeige);
		font-size: 19px;
		line-height: 1.1;
		text-transform: var(--ueberschrift-form);
	}
	.tv-reihe {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
		gap: 8px;
		align-items: start;
	}
	.tv-karte {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 9px;
		background: var(--flaeche);
		border: var(--karte-randbreite) solid var(--karte-rand);
		border-radius: var(--radius-blatt-a);
		box-shadow: var(--karte-schatten);
		outline: var(--karte-umriss);
		outline-offset: -4px;
	}
	.tv-eti {
		font-size: 8px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--zweit-text);
	}
	/* Alm: Wanderweg-Markierung wie vor den Abschnitten der App */
	.tv-huelle[data-theme='alm'] .tv-eti::before {
		content: '';
		display: inline-block;
		width: 11px;
		height: 7px;
		margin-right: 5px;
		vertical-align: 0;
		background: linear-gradient(#c8102e 0 33%, #ffffff 33% 66%, #c8102e 66%);
		box-shadow: 0 0 0 1px #c8102e;
	}
	.tv-aufgabe {
		display: flex;
		align-items: center;
		gap: 5px;
		padding: 4px 6px;
		border-radius: var(--radius-klein);
		background: var(--warnung-flaeche);
		font-weight: 700;
		font-size: 10px;
	}
	.tv-aufgabe i {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--warnung);
		flex: none;
	}
	.tv-haupt {
		display: flex;
		flex-direction: column;
		gap: 1px;
		padding: 7px 8px;
		border-radius: var(--radius-mittel);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.tv-haupt small {
		font-size: 8px;
		font-weight: 700;
		opacity: 0.9;
	}
	.tv-haupt b {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 13px;
		line-height: 1.1;
		text-transform: var(--ueberschrift-form);
	}
	.tv-knoepfe {
		display: flex;
		gap: 5px;
		align-items: center;
	}
	.tv-knopf {
		padding: 3px 9px;
		border-radius: var(--radius-knopf);
		background: var(--akzent);
		color: var(--akzent-text);
		font-weight: 700;
		font-size: 9px;
	}
	.tv-chip {
		padding: 2px 7px;
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--farbe-petrol-900);
		font-size: 9px;
	}
	.tv-kachel {
		display: flex;
		flex-direction: column;
		gap: 3px;
		padding: 9px;
		border-radius: var(--radius-blatt-b);
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
		border: var(--karte-randbreite) solid var(--karte-rand);
		box-shadow: var(--karte-schatten);
	}
	.tv-zahl {
		font-family: var(--schrift-anzeige);
		font-size: 24px;
		line-height: 1;
	}
	.tv-zahl small {
		font-size: 11px;
	}
	.tv-balken {
		height: 4px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--zweit-text) 15%, transparent);
		overflow: hidden;
	}
	.tv-balken i {
		display: block;
		width: 57%;
		height: 100%;
		background: var(--zweit-akzent);
	}
	.tv-leiste {
		display: none;
	}

	/* Schmal (Handy): ohne Navigation links, die Leiste steht unten. */
	@container (max-width: 420px) {
		.tv {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: minmax(0, 1fr) auto;
		}
		.tv-nav {
			display: none;
		}
		.tv-leiste {
			display: grid;
			grid-template-columns: repeat(3, 1fr);
			background: var(--leiste);
			color: var(--leiste-leise);
			border-top: 1px solid var(--leiste-rand);
			font-size: 9px;
			font-weight: 700;
			text-align: center;
			padding: 6px 0;
		}
		.tv-leiste .an {
			color: var(--leiste-marke);
		}
	}
	.klein .tv {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr) auto;
	}
	.klein .tv-nav {
		display: none;
	}
	.klein .tv-inhalt {
		padding: 9px 8px 6px;
		gap: 6px;
	}
	.klein .tv-gruss {
		font-size: 14px;
	}
	.klein .tv-reihe {
		grid-template-columns: minmax(0, 1fr);
	}
	.klein .tv-kachel,
	.klein .tv-knoepfe,
	.klein .tv-aufgabe,
	.klein .tv-datum {
		display: none;
	}
	.klein .tv-leiste {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		background: var(--leiste);
		color: var(--leiste-leise);
		border-top: 1px solid var(--leiste-rand);
		font-size: 8px;
		font-weight: 700;
		text-align: center;
		padding: 5px 0;
	}
	.klein .tv-leiste .an {
		color: var(--leiste-marke);
	}
	/* Im Dunkeln wird die Fläche dunkel; die feste Rohfarbe wäre dort unlesbar (Kontrast-Scan 11.12.). */
	:global(:root[data-modus='dunkel']) .tv-chip {
		color: var(--text-stark);
	}
</style>
