<script lang="ts">
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';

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

<svelte:head><title>Hilfe & Kinderschutz · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	titel="Hilfe & Kinderschutz"
	untertitel="Wenn es dir nicht gut geht oder dir etwas komisch vorkommt: Du bist nicht allein."
/>

<section class="kinder" aria-labelledby="fuer-kinder">
	<h2 id="fuer-kinder">Für Kinder und Jugendliche</h2>
	<p>
		Niemand darf dir wehtun, dir Angst machen oder dich so berühren, dass es sich falsch anfühlt.
		Auch nicht Erwachsene, die du kennst. Es ist nie deine Schuld. Erzähl es einer Person, der du
		vertraust, oder ruf an.
	</p>
	<a class="gross" href="tel:147"
		><span class="nummer">147</span><span
			>Rat auf Draht anrufen<br /><small>anonym · kostenlos · rund um die Uhr</small></span
		></a
	>
</section>

<section aria-labelledby="notrufe">
	<h2 id="notrufe">Notrufe</h2>
	<ul class="notrufe">
		{#each notrufe as n (n.nummer)}
			<li>
				<a href="tel:{n.nummer}" class="notruf">
					<span class="nummer">{n.nummer}</span>
					<span class="text"><strong>{n.name}</strong><span>{n.text}</span></span>
				</a>
			</li>
		{/each}
	</ul>
</section>

<section aria-labelledby="erwachsene">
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
					<strong>{s.name} ↗</strong>
					<span>{s.text}</span>
				</a>
			</li>
		{/each}
	</ul>
	<p class="pfarre">
		Ansprechperson in der Pfarre Hofkirchen: <em>wird vor dem Echtbetrieb eingetragen</em>
	</p>
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding-bottom: 26px;
	}
	h2 {
		margin: 0;
		font-size: 19px;
	}
	p {
		margin: 0;
		line-height: 1.6;
		max-width: 62ch;
	}
	.kinder {
		background: var(--flaeche);
		border-radius: var(--radius-blatt-a);
		padding: 22px;
		margin-bottom: 24px;
	}
	.gross {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 14px 18px;
		border-radius: 20px;
		background: var(--farbe-wappen-rot);
		color: #ffffff;
		text-decoration: none;
		font-weight: 700;
		align-self: flex-start;
	}
	.gross .nummer {
		font-family: var(--schrift-anzeige);
		font-size: 40px;
		font-weight: 400;
		line-height: 1;
	}
	small {
		font-weight: 400;
		opacity: 0.9;
	}
	.notrufe,
	.stellen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
	}
	@media (min-width: 760px) {
		.notrufe {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.stellen {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.notruf,
	.stelle {
		height: 100%;
		display: flex;
		gap: 14px;
		padding: 14px 16px;
		background: var(--flaeche);
		border-radius: 18px;
		color: var(--text);
		text-decoration: none;
	}
	.notruf .nummer {
		font-family: var(--schrift-anzeige);
		font-size: 30px;
		color: var(--farbe-wappen-rot);
		line-height: 1;
		min-width: 52px;
	}
	.text,
	.stelle {
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: 14px;
	}
	.stelle strong {
		color: var(--akzent);
		font-size: 15px;
	}
	.einleitung {
		color: var(--text-leise);
	}
	.pfarre {
		font-size: 14px;
		color: var(--text-leise);
	}
</style>
