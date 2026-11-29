<script lang="ts">
	import { asset } from '$app/paths';
	import { fundBild } from '#lib/bilder.ts';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { wortschatz } from '#lib/wortschatz.ts';
	import { liegtSeit, type Fundstueck } from '#lib/demo/fundbuero.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import {
		demo,
		fundAustragen,
		fundMelden,
		fundMeldungZurueckziehen
	} from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	const leitung = $derived(demo.rolle === 'leitung');

	// Betrifft nur die eigene Familie bzw. die App-Daten: sofort, mit Rückgängig (Spez. §4.1).
	function melde(f: Fundstueck) {
		const umkehr = fundMelden(f.id);
		if (umkehr)
			melden(`Gemeldet: ${f.was}. Die Leitung meldet sich wegen der Übergabe.`, {
				rueckgaengig: umkehr
			});
	}
	function austragen(f: Fundstueck) {
		const umkehr = fundAustragen(f.id);
		if (umkehr) melden(`${f.was} ist ausgetragen.`, { rueckgaengig: umkehr });
	}
	const datum = new Intl.DateTimeFormat('de-AT', { day: 'numeric', month: 'long' });
	const heute = tagSchluessel(new Date());
	/* Leerraum über dem Gegenstand im Bild (Anteil der Breite): so greift die Klammer zu. */
	const LUFT_OBEN: Record<string, number> = { kappe: 0.12, schuh: 0.24 };
</script>

<svelte:head><title>Fundbüro · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	archiv="fundbuero"
	titel="Fundbüro"
	untertitel="Liegen gebliebene Sachen von Gruppenstunden und Ausflügen."
>
	<!-- Design-Runde B2 (F-52): der Datenschutz-Kasten steht im ⓘ. -->
	{#snippet info()}
		<Erklaerung
			begriff="fundbuero"
			text="{wortschatz.fundbuero.erklaerung}{leitung
				? ' Beim Austragen wird das Foto gelöscht.'
				: ''}"
		/>
	{/snippet}
</SeitenKopf>

{#if demo.fundstuecke.length === 0}
	<div class="abstand">
		<Leer titel="Das Fundbüro ist leer" text="Alles ist wieder bei seinen Besitzer*innen." />
	</div>
{/if}

<!--
	Redesign 30.11. (User: „Fundbüro hat sich noch gar nicht geändert“): eine
	Wäscheleine an der Holzwand über die ganze Breite. Jedes Fundstück hängt mit
	einer Holzklammer am Seil, der Papier-Anhänger baumelt darunter.
-->
<ul class={['raster', { leer: demo.fundstuecke.length === 0 }]}>
	{#each demo.fundstuecke as f, i (f.id)}
		<li class="karte" style:--neigung="{[-3, 2.5, -1.5, 3, -2][i % 5]}deg">
			<svg class="klammer" viewBox="0 0 16 34" width="16" height="34" aria-hidden="true">
				<rect x="1" y="0" width="6.5" height="34" rx="2" fill="#c89b62" />
				<rect x="8.5" y="0" width="6.5" height="34" rx="2" fill="#b38550" />
				<rect x="0" y="13" width="16" height="4" rx="1" fill="#8f979a" />
			</svg>
			<!-- Illustration des Gegenstands, bis es Fotos gibt (Brief §13.3: nie Personen). -->
			<img
				class="bild"
				src={asset(fundBild(f.bild))}
				alt=""
				width="200"
				height="200"
				style:--luft={LUFT_OBEN[f.bild ?? ''] ?? 0}
			/>
			<!-- Paket 4: Die Angaben stehen auf einem Papier-Anhänger, der am Fundstück hängt. -->
			<div class="text anhaenger">
				<div class="titelzeile">
					<h2>{f.was}</h2>
					{#if leitung}
						<MehrMenue
							bezeichnung={f.was}
							eintraege={[
								{ text: 'Abgeholt, austragen', aktion: () => austragen(f), gefahr: true }
							]}
						/>
					{/if}
				</div>
				<p class="seit">{liegtSeit(f.gefunden, heute)}</p>
				<p>{f.beschreibung}</p>
				<p class="leise">{f.wo} · gefunden am {datum.format(new Date(f.gefunden + 'T12:00'))}</p>
			</div>
			{#if leitung}
				{#if demo.fundGemeldet.includes(f.id)}
					<p class="status">Eine Familie hat sich gemeldet. Bitte die Übergabe vereinbaren.</p>
				{/if}
			{:else if demo.fundGemeldet.includes(f.id)}
				<p class="status">
					Danke! Die Leitung meldet sich wegen der Übergabe.
					<ErfolgKnopf
						art="zurueckziehen"
						ansage="Zurückgenommen"
						variante="leise"
						onaktion={() => fundMeldungZurueckziehen(f.id)}>Zurücknehmen</ErfolgKnopf
					>
				</p>
			{:else}
				<ErfolgKnopf
					art="fundstueck"
					ansage="Gemeldet"
					variante="neben"
					class="unten"
					onaktion={() => melde(f)}>Das gehört uns!</ErfolgKnopf
				>
			{/if}
		</li>
	{/each}
</ul>

<style>
	.abstand {
		margin-top: var(--abstand-4);
	}
	/*
	 * Holzwand: warme Bretter über die ganze Breite. Jede Reihe hat ihr Seil;
	 * es entsteht aus den Seilstücken der einzelnen Fundstücke (je eins mit
	 * Durchhang, über den halben Abstand hinaus), so läuft es ohne Lücke durch.
	 */
	.raster {
		--luecke: var(--abstand-4);
		list-style: none;
		margin: var(--abstand-4) 0 0;
		padding: var(--abstand-3) var(--abstand-5) var(--abstand-5);
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
		gap: var(--abstand-5) var(--luecke);
		border-radius: var(--radius-gross);
		background:
			linear-gradient(to bottom, rgb(255 255 255 / 0.35), transparent 40%),
			repeating-linear-gradient(90deg, transparent 0 118px, rgb(120 86 40 / 0.13) 118px 120px),
			#ecdcbc;
		box-shadow:
			inset 0 0 0 1px rgb(120 86 40 / 0.14),
			inset 0 -30px 40px -30px rgb(120 86 40 / 0.18);
		overflow: hidden;
	}
	.raster.leer {
		display: none;
	}
	.karte {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0;
		padding-top: 30px;
	}
	/* Das Seilstück mit Durchhang. */
	.karte::before {
		content: '';
		position: absolute;
		top: 0;
		left: calc(var(--luecke) / -2 - 1px);
		right: calc(var(--luecke) / -2 - 1px);
		height: 34px;
		background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 34' preserveAspectRatio='none'%3E%3Cpath d='M0 8 Q50 40 100 8' fill='none' stroke='%237a5a30' stroke-width='3' vector-effect='non-scaling-stroke'/%3E%3Cpath d='M0 7 Q50 39 100 7' fill='none' stroke='%23c9a46b' stroke-width='1' stroke-dasharray='3 3' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E")
			no-repeat 0 0 / 100% 100%;
		pointer-events: none;
	}
	.klammer {
		position: absolute;
		top: 13px;
		left: 50%;
		margin-left: -8px;
		z-index: 2;
		filter: drop-shadow(1px 2px 1px rgb(60 40 10 / 0.3));
	}
	/* Der Gegenstand hängt leicht schief an der Klammer. */
	.bild {
		display: block;
		width: min(100%, 190px);
		height: auto;
		aspect-ratio: 1;
		object-fit: contain;
		/* Oben ist im Bild etwas Luft: so sitzt die Klammer am Gegenstand. */
		margin: calc(-18px - 190px * var(--luft)) 0 -22px;
		rotate: var(--neigung);
		transform-origin: 50% 15%;
		filter: drop-shadow(0 8px 8px rgb(60 40 10 / 0.22));
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.35rem;
		line-height: 1.15;
	}
	p {
		margin: 0;
	}
	.leise {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	/*
	 * Kofferanhänger aus Papier: Karton mit abgeschrägten oberen Ecken,
	 * gestanztes Loch mit Öse und eine Schnur hinauf zum Gegenstand.
	 */
	.anhaenger {
		position: relative;
		align-self: stretch;
		margin-top: var(--abstand-4);
		padding: 30px var(--abstand-3) var(--abstand-3);
		border-radius: 18px 18px var(--radius-mittel) var(--radius-mittel);
		background: linear-gradient(to bottom, rgb(0 0 0 / 0.035), transparent 30px), #fbf5e6;
		box-shadow:
			0 0 0 1px rgb(150 120 60 / 0.22),
			0 6px 14px rgb(60 40 10 / 0.16);
	}
	.anhaenger::before {
		content: '';
		position: absolute;
		top: 9px;
		left: 50%;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		border-radius: 50%;
		background: #ecdcbc;
		box-shadow:
			0 0 0 3px #e2cfa4,
			inset 0 1px 2px rgb(60 40 10 / 0.3);
	}
	.anhaenger::after {
		content: '';
		position: absolute;
		top: calc(-1 * var(--abstand-4) - 6px);
		left: 50%;
		width: 1.5px;
		height: calc(var(--abstand-4) + 21px);
		margin-left: -0.75px;
		background: #8a6a3c;
	}
	.seit {
		align-self: flex-start;
		padding: 1px var(--abstand-2);
		border: 1.5px solid #b8312f;
		border-radius: 4px;
		color: #b8312f;
		font-size: var(--text-etikett);
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		rotate: -2deg;
	}
	.titelzeile {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	/* Knopf bzw. Status unten bündig, auch wenn die Anhänger verschieden hoch hängen. */
	.karte > :global(.unten),
	.karte > .status {
		align-self: stretch;
		margin-top: auto;
	}
	.anhaenger {
		margin-bottom: var(--abstand-2);
	}
	.status {
		background: var(--akzent-hell);
		color: var(--navigation);
		border-radius: var(--radius-mittel);
		padding: var(--abstand-2) var(--abstand-3);
		font-size: 14px;
	}
	/*
	 * Am Handy zwei Fundstücke je Seil, kleiner; bei ganz schmalen Geräten
	 * eins. Die Wand reicht bis an den Rand.
	 */
	@media (max-width: 639px) {
		.raster {
			--luecke: var(--abstand-3);
			grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
			padding: var(--abstand-2) var(--abstand-3) var(--abstand-4);
			row-gap: var(--abstand-4);
		}
		.bild {
			width: min(100%, 120px);
			margin-top: calc(-12px - 120px * var(--luft));
			margin-bottom: -14px;
		}
		h2 {
			font-size: 1.1rem;
		}
		.anhaenger {
			padding: 26px var(--abstand-2) var(--abstand-2);
		}
		.karte > :global(.unten) {
			padding-inline: var(--abstand-2);
			font-size: 14px;
			white-space: nowrap;
		}
	}
</style>
