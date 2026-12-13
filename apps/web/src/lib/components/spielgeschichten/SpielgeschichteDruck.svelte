<script lang="ts">
	import {
		SG_ART_TEXT,
		passFelder,
		type Kapitel,
		type Spielgeschichte
	} from '#lib/demo/spielgeschichten.ts';

	/*
	 * Druckvorlagen einer Spielgeschichte (Block B, 13.12.). Am Bildschirm
	 * unsichtbar, beim Drucken zeigt die Seite nur den gewählten Bogen.
	 *
	 * Pass: zwei je A4-Seite zum Auseinanderschneiden, ein Feld je Kapitel bzw.
	 * Posten (wie der Boarding-Pass aus der Grundschulung, aber automatisch aus
	 * den Stationen). Karten: zwei je Seite, für jede Leitungsrolle (Reise:
	 * Aufgabe, Verkleidung, ihre Stichworte je Kapitel) bzw. jeden Posten und
	 * die Zentrale (Geländespiel: Bringen, Aufgabe, Bekommt, Sätze, Hinweise).
	 */
	let { spielgeschichte: g, was }: { spielgeschichte: Spielgeschichte; was: string } = $props();

	const felder = $derived(passFelder(g));
	const alleStationen = $derived<Kapitel[]>(
		g.art === 'reise' ? [g.einstieg, ...g.kapitel, g.abschluss] : [g.einstieg, g.abschluss]
	);
	const stichwortVon = (rolle: string) =>
		alleStationen
			.map((k) => ({
				titel: k.titel,
				text: (k.ueberleitung ?? []).filter((u) => u.rolle === rolle).map((u) => u.stichworte)
			}))
			.filter((x) => x.text.length);
</script>

{#if was === 'pass'}
	<div class="bogen druck" data-was="pass">
		{#each [0, 1] as n (n)}
			<section class="pass" aria-label="{g.pass.titel} {n + 1}">
				<header>
					<span class="art">{SG_ART_TEXT[g.art]}</span>
					<strong>{g.pass.titel}</strong>
					<span class="titel">{g.titel}</span>
				</header>
				<p class="name">
					{g.art === 'posten' ? 'Gruppe' : 'Name'}: <span class="linie"></span>
				</p>
				<ol class="felder" style:--spalten={Math.min(4, Math.ceil(felder.length / 2))}>
					{#each felder as f, i (i)}
						<li>
							<span class="feld-titel">{f}</span>
							<span class="feld-box">{g.pass.feld}</span>
						</li>
					{/each}
				</ol>
				<footer>Gut gemacht, wenn alle {felder.length} Felder voll sind!</footer>
			</section>
		{/each}
	</div>
{:else if was === 'karten'}
	<div class="bogen druck" data-was="karten">
		{#if g.art === 'reise'}
			{#each g.rollen.filter((r) => r.wer === 'leitung') as r (r.name)}
				<section class="karte">
					<header>
						<span class="art">Rolle</span><strong>{r.name}</strong><span class="titel"
							>{g.titel}</span
						>
					</header>
					<p><b>Aufgabe:</b> {r.aufgabe}</p>
					{#if r.verkleidung}<p><b>Verkleidung:</b> {r.verkleidung}</p>{/if}
					{#if g.ritual}<p><b>Ritual:</b> {g.ritual}</p>{/if}
					{#if stichwortVon(r.name).length}
						<p><b>Deine Stichworte:</b></p>
						<ul>
							{#each stichwortVon(r.name) as s (s.titel)}<li>
									<i>{s.titel}:</i>
									{s.text.join('; ')}
								</li>{/each}
						</ul>
					{/if}
					<p class="leise">Auch ohne Text: überall mitspielen und mitleben.</p>
				</section>
			{/each}
		{:else}
			<section class="karte">
				<header>
					<span class="art">Zentrale</span><strong>{g.zentrale.titel}</strong><span class="titel"
						>{g.titel}</span
					>
				</header>
				<p><b>Aufgabe:</b> {g.zentrale.aufgabe}</p>
				{#if g.zentrale.gibt?.length}<p><b>Gibt aus:</b> {g.zentrale.gibt.join(', ')}</p>{/if}
				{#if g.versteckt?.length}<p><b>Im Gelände versteckt:</b> {g.versteckt.join(', ')}</p>{/if}
				<p><b>Geschafft, wenn:</b> {g.ziel}</p>
				{#if g.lichtstation}<p><b>Lichtstation:</b> {g.lichtstation}</p>{/if}
			</section>
			{#each g.posten as p (p.id)}
				<section class="karte">
					<header>
						<span class="art">Posten</span><strong>{p.titel} · {p.rolle}</strong><span class="titel"
							>{g.titel}</span
						>
					</header>
					{#if p.bringen}<p><b>Bringen:</b> {p.bringen.was}</p>{/if}
					<p><b>Aufgabe:</b> {p.aufgabe}</p>
					<p><b>Bekommt:</b> {p.belohnung}</p>
					{#if p.erstNach}<p>
							<b>Erst wenn:</b>
							{p.erstNach === 'alle'
								? 'alle anderen Posten geschafft sind'
								: p.erstNach.map((x) => g.posten.find((q) => q.id === x)?.titel ?? x).join(', ')}
						</p>{/if}
					{#if p.saetze?.length}<p>
							<b>Typische Sätze:</b>
							{p.saetze.map((s) => `„${s}“`).join(' ')}
						</p>{/if}
					{#if p.hinweise?.length}
						<p><b>Hinweise, erst nach und nach:</b></p>
						<ol>
							{#each p.hinweise as h, i (i)}<li>{h}</li>{/each}
						</ol>
					{/if}
					{#if p.material?.length}<p><b>Material:</b> {p.material.join(', ')}</p>{/if}
					{#if g.rollen.find((r) => r.name === p.rolle)?.verkleidung}<p>
							<b>Verkleidung:</b>
							{g.rollen.find((r) => r.name === p.rolle)?.verkleidung}
						</p>{/if}
				</section>
			{/each}
		{/if}
	</div>
{/if}

<style>
	.bogen {
		display: none;
	}
	@media print {
		.bogen {
			display: grid !important;
			grid-template-columns: 1fr;
			gap: 0;
			color: #000;
			font-family: var(--schrift-text, sans-serif);
		}
		.pass,
		.karte {
			box-sizing: border-box;
			height: 128mm;
			padding: 7mm 8mm;
			border: 1.5px dashed #555;
			break-inside: avoid;
			display: flex !important;
			flex-direction: column;
			gap: 3mm;
			overflow: hidden;
		}
		.karte {
			border-style: solid;
			font-size: 11pt;
			gap: 1.5mm;
		}
		header {
			display: flex !important;
			align-items: baseline;
			gap: 3mm;
			flex-wrap: wrap;
			border-bottom: 2px solid #000;
			padding-bottom: 2mm;
		}
		header strong {
			font-size: 18pt;
			font-family: var(--schrift-anzeige, serif);
			font-weight: 400;
		}
		.art {
			font-size: 9pt;
			text-transform: uppercase;
			letter-spacing: 0.08em;
		}
		.titel {
			margin-left: auto;
			font-size: 10pt;
		}
		.name {
			display: flex !important;
			gap: 2mm;
			margin: 0;
			font-weight: 700;
		}
		.linie {
			flex: 1;
			border-bottom: 1px solid #000;
		}
		.felder {
			list-style: none;
			margin: 0;
			padding: 0;
			flex: 1;
			display: grid !important;
			grid-template-columns: repeat(var(--spalten), 1fr);
			gap: 3mm;
		}
		.felder li {
			display: flex !important;
			flex-direction: column;
			border: 1px solid #000;
			border-radius: 3mm;
			padding: 2mm;
			min-height: 0;
		}
		.feld-titel {
			font-weight: 700;
			font-size: 10pt;
		}
		.feld-box {
			flex: 1;
			display: grid !important;
			place-items: center;
			font-size: 8pt;
			color: #888;
		}
		footer {
			font-size: 9pt;
			text-align: center;
		}
		p,
		ul,
		ol {
			margin: 0;
		}
		ul,
		ol {
			padding-left: 5mm;
		}
		.leise {
			font-size: 9pt;
			color: #555;
		}
	}
</style>
