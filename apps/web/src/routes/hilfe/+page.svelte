<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Notrufnummer from '#lib/components/Notrufnummer.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { wortschatz } from '#lib/wortschatz.ts';

	// Kontakte laut KJS Linz, „Kinderschutz: Im Anlassfall – was tun?“ (Stand Oktober 2026).
	const notrufe = [
		{
			nummer: '147',
			name: 'Rat auf Draht',
			text: 'Für Kinder und Jugendliche: anonym, kostenlos, rund um die Uhr.'
		},
		{ nummer: '112', name: 'Euro-Notruf', text: 'Wenn jemand in Gefahr ist.' },
		{ nummer: '144', name: 'Rettung', text: 'Bei Verletzung oder Krankheit.' },
		{ nummer: '133', name: 'Polizei', text: 'Wenn du bedroht wirst.' }
	];

	const stellen = [
		{
			name: 'Rat auf Draht',
			text: 'Telefon 147, Chat und Online-Beratung',
			url: 'https://www.rataufdraht.at/'
		},
		{
			name: 'Kinderschutzzentren OÖ',
			text: 'Beratung in deiner Nähe',
			url: 'https://kinderschutzzentren-ooe.at/'
		},
		{
			name: 'Kinderschutzbeauftragte der KJS Linz',
			text: 'Ansprechperson der Katholischen Jungschar, auch anonym',
			url: 'https://www.dioezese-linz.at/kjs/menschen/juliaschoerkhuber'
		},
		{
			name: 'Ombudsstelle der Diözese Linz',
			text: 'Bei Fragen zu sexuellem Missbrauch',
			url: 'https://www.dioezese-linz.at/institution/8118'
		},
		{
			name: 'ansprechen.at',
			text: 'Stabsstelle für Gewaltprävention der Diözese Linz',
			url: 'https://www.dioezese-linz.at/ansprechen'
		}
	];
</script>

<svelte:head><title>{wortschatz.hilfe.name} · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel={wortschatz.hilfe.name}
	untertitel="Wenn es dir nicht gut geht oder dir etwas komisch vorkommt: Du bist nicht allein."
/>

<section class="kinder" aria-labelledby="fuer-kinder">
	<span class="medaillon" aria-hidden="true"><Icon name="hand-heart" groesse={24} /></span>
	<h2 id="fuer-kinder">Für Kinder und Jugendliche</h2>
	<p>
		Niemand darf dir wehtun, dir Angst machen oder dich so berühren, dass es sich falsch anfühlt.
		Auch nicht Erwachsene, die du kennst. Es ist nie deine Schuld. Erzähl es einer Person, der du
		vertraust, oder ruf an.
	</p>
	<Notrufnummer gross nummer="147" name="Rat auf Draht" text="rund um die Uhr, anonym, kostenlos" />
</section>

<section class="notfallkarte" aria-labelledby="notrufe">
	<header class="karten-kopf">
		<Icon name="triangle-alert" groesse={18} />
		<h2 id="notrufe">Notrufe</h2>
	</header>
	<p class="einleitung">Alle Nummern sind kostenlos. Tippe sie selbst ins Telefon ein.</p>
	<ul class="notrufe">
		{#each notrufe as n (n.nummer)}
			<li>
				<Notrufnummer nummer={n.nummer} name={n.name} text={n.text} />
			</li>
		{/each}
	</ul>
</section>

<section class="erwachsene" aria-labelledby="erwachsene">
	<h2 id="erwachsene">Für Eltern, Leiter*innen und alle, die sich Sorgen machen</h2>
	<p class="einleitung">
		Auch bei einem vagen Gefühl kannst du dich melden, gerne auch anonym. Ob die Sorge begründet
		ist, musst du nicht selbst entscheiden. Dabei helfen dir die Beratungsstellen.
	</p>
	<ul class="stellen">
		{#each stellen as s (s.url)}
			<li>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- externer Link -->
				<a href={s.url} target="_blank" rel="noopener noreferrer" class="stelle">
					<span class="stelle-zeichen" aria-hidden="true"
						><Icon name="message-square" groesse={18} /></span
					>
					<span class="stelle-text"
						><strong>{s.name} <Icon name="external-link" groesse="0.95em" /></strong><span
							>{s.text}</span
						></span
					>
				</a>
			</li>
		{/each}
	</ul>
	<p class="pfarre">
		<Icon name="church" groesse={18} />
		<span
			>Ansprechperson in der Pfarre Hofkirchen: <em>wird vor dem Echtbetrieb eingetragen</em></span
		>
	</p>
</section>

<style>
	/* Design-Runde 13.12.: ruhig wie eine Notfallkarte. Große Nummern, klare
	   Flächen, keine Bewegung, keine Anruf-Knöpfe. */
	section {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		margin-bottom: var(--abstand-5);
		max-width: 1100px;
	}
	h2 {
		margin: 0;
		font-size: var(--text-h3);
	}
	p {
		margin: 0;
		line-height: 1.6;
		max-width: 62ch;
	}
	/* Für Kinder: warmer Bogen, Medaillon links, die 147 groß rechts. */
	.kinder {
		display: grid;
		grid-template-columns: 56px minmax(0, 1fr);
		column-gap: var(--abstand-4);
		row-gap: var(--abstand-2);
		align-items: start;
		padding: var(--abstand-5);
		border-radius: var(--radius-gross);
		background:
			radial-gradient(
				ellipse at 100% 0%,
				color-mix(in srgb, var(--farbe-wappen-rot) 7%, transparent),
				transparent 60%
			),
			var(--papier);
		color: var(--papier-text);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 14px 28px -20px rgb(0 0 0 / 0.4);
	}
	.kinder > :not(.medaillon) {
		grid-column: 2;
	}
	.kinder > :global(.nummer-karte) {
		grid-column: 2;
		margin-top: var(--abstand-2);
	}
	.medaillon {
		grid-row: 1 / span 3;
		width: 56px;
		height: 56px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: color-mix(in srgb, var(--farbe-wappen-rot) 10%, var(--flaeche));
		color: var(--farbe-wappen-rot);
		box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--farbe-wappen-rot) 30%, transparent);
	}
	@media (min-width: 900px) {
		.kinder {
			grid-template-columns: 56px minmax(0, 1fr) auto;
		}
		.kinder > :global(.nummer-karte) {
			grid-column: 3;
			grid-row: 1 / span 2;
			margin-top: 0;
			align-self: center;
		}
	}
	/* Notfallkarte: ein Bogen mit rotem Kopf, Nummern nebeneinander. */
	.notfallkarte {
		gap: 0;
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 14px 28px -20px rgb(0 0 0 / 0.4);
		overflow: hidden;
	}
	.karten-kopf {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px var(--abstand-4);
		background: var(--farbe-wappen-rot);
		color: #fff;
	}
	:global(:root[data-modus='dunkel']) .karten-kopf {
		background: #8f2a26;
	}
	.karten-kopf h2 {
		font-size: 1rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.notfallkarte .einleitung {
		padding: var(--abstand-3) var(--abstand-4) 0;
	}
	.notrufe,
	.stellen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-2);
	}
	.notrufe {
		gap: 0;
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-3);
	}
	.notrufe > li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.notrufe :global(.nummer-karte) {
		background: transparent;
	}
	@media (min-width: 760px) {
		.notrufe {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.notrufe > li + li {
			border-top: 0;
			border-left: 1px solid var(--farbe-linie);
		}
		.stellen {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.stelle {
		height: 100%;
		display: grid;
		grid-template-columns: 36px minmax(0, 1fr);
		align-items: start;
		gap: var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--papier);
		box-shadow: 0 0 0 1px var(--farbe-linie);
		color: var(--text);
		text-decoration: none;
		font-size: var(--text-mittel);
	}
	.stelle:hover {
		box-shadow: 0 0 0 2px var(--akzent);
	}
	.stelle:focus-visible {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	.stelle-zeichen {
		width: 36px;
		height: 36px;
		display: grid;
		place-items: center;
		border-radius: 10px;
		background: color-mix(in srgb, var(--akzent) 12%, var(--flaeche));
		color: var(--akzent);
	}
	.stelle-text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.stelle strong {
		color: var(--akzent);
		font-size: var(--text-lesen);
	}
	.einleitung {
		color: var(--text-leise);
	}
	.pfarre {
		display: flex;
		align-items: center;
		gap: 10px;
		max-width: none;
		padding: var(--abstand-3) var(--abstand-4);
		border: 1.5px dashed var(--farbe-linie);
		border-radius: var(--radius-mittel);
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	@media (max-width: 559px) {
		.kinder {
			grid-template-columns: minmax(0, 1fr);
			padding: var(--abstand-4);
		}
		.kinder > :not(.medaillon),
		.kinder > :global(.nummer-karte) {
			grid-column: 1;
		}
		.medaillon {
			grid-row: auto;
			width: 48px;
			height: 48px;
		}
	}
</style>
