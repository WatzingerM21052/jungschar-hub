<script lang="ts">
	import { aktionVorbei } from '#lib/demo/archiv.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { resolve } from '$app/paths';
	import AktionsBild from '#lib/components/AktionsBild.svelte';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import StatusChip from '#lib/components/StatusChip.svelte';
	import { wortschatz } from '#lib/wortschatz.ts';
	import {
		aktionen,
		angemeldeteKinder,
		anmeldeStatus,
		type AktionDetail
	} from '#lib/demo/aktionen.ts';
	import { kinderDesKontos } from '#lib/demo/familie.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { tagSchluessel } from '#lib/kalender.ts';

	const heute = demoStichtag(tagSchluessel(new Date()));

	// Design-Runde D1 (Spez. §2): Familie und Jugend sehen in der Fußzeile den
	// Stand der eigenen Kinder. Die Karte der Leitung bleibt, wie sie ist.
	const kinder = $derived(demo.rolle === 'leitung' ? [] : kinderDesKontos());
	function fusszeile(aktion: AktionDetail): { haken: boolean; text: string } {
		if (demo.rolle === 'leitung')
			return { haken: false, text: `Anmeldung bis ${aktion.anmeldeschlussText}` };
		const ids = angemeldeteKinder(
			aktion.id,
			kinder.map((k) => k.id),
			demo.termine
		);
		// Angemeldet steht mit Haken-Icon davor (Rework P1).
		if (ids.length) {
			if (demo.rolle === 'jugend') return { haken: true, text: 'Du bist angemeldet' };
			const namen = kinder.filter((k) => ids.includes(k.id)).map((k) => k.vorname);
			return { haken: true, text: `${namen.join(', ')} angemeldet` };
		}
		return {
			haken: false,
			text:
				anmeldeStatus(aktion, heute) === 'geschlossen'
					? 'Anmeldung beendet'
					: `Anmeldung bis ${aktion.anmeldeschlussText}`
		};
	}
</script>

<svelte:head><title>{wortschatz.aktionen.name} · Jungschar-Hub</title></svelte:head>

<SeitenKopf
	archiv="aktionen"
	titel={wortschatz.aktionen.name}
	untertitel="Ausflüge, Sternsingen und Lager. Alles, wofür man sich anmelden kann."
/>

<ul class="liste">
	<!-- Archiv (28.11.): Vorbei steht unten im Archiv, nicht mehr in der Liste. -->
	{#each aktionen.filter((a) => !aktionVorbei(a)) as aktion (aktion.id)}
		{@const fuss = fusszeile(aktion)}
		{@const frei = Math.max(0, aktion.plaetze - aktion.angemeldet)}
		<li>
			<a class="karte" href={resolve('/aktionen/[id]', { id: aktion.id })}>
				<!--
					Wunschliste 30.11. („edler“): Status und Zeitraum liegen als Glas-Plaketten
					auf dem Bild, darunter Titel, Fakten, Plätze und ein ruhiger Fuß.
				-->
				<div class="bild">
					<AktionsBild id={aktion.id} />
					<span class="plakette status"><StatusChip status={anmeldeStatus(aktion, heute)} /></span>
					<span class="plakette zeit"
						><Icon name="calendar-days" groesse={16} />{aktion.zeitraum}</span
					>
				</div>
				<div class="inhalt">
					<h2>{aktion.titel}</h2>
					<p class="kurz">{aktion.kurz}</p>
					<ul class="fakten">
						<li><Icon name="map-pin" groesse={16} />{aktion.ort}</li>
						<li><Icon name="users" groesse={16} />{aktion.fuer}</li>
					</ul>
					<div class="plaetze" class:knapp={frei > 0 && frei <= 5}>
						<span class="frei"
							>{frei === 0
								? 'Ausgebucht'
								: frei <= 5
									? `Nur noch ${frei} ${frei === 1 ? 'Platz' : 'Plätze'} frei`
									: `${frei} Plätze frei`}</span
						>
						<Fortschritt angemeldet={aktion.angemeldet} plaetze={aktion.plaetze} />
					</div>
					<div class="fuss">
						<span class="stand" class:angemeldet={fuss.haken}
							><Icon
								name={fuss.haken ? 'circle-check' : 'calendar-clock'}
								groesse={16}
							/>{fuss.text}</span
						>
						<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse={18} /></span>
					</div>
				</div>
			</a>
		</li>
	{/each}
</ul>

<style>
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 760px) {
		.liste {
			grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
			gap: var(--abstand-4);
		}
	}
	.karte {
		height: 100%;
		display: flex;
		flex-direction: column;
		background: var(--flaeche);
		border-radius: var(--radius-blatt-b);
		color: var(--text);
		text-decoration: none;
		border: 1px solid var(--farbe-linie);
		transition: border-color 0.15s ease;
		overflow: hidden;
	}
	/* Karten ohne Schatten (Rework P1): Hover nur über Randfarbe und Pfeil, keine Bewegung. */
	.karte:hover {
		border-color: var(--akzent);
	}
	.karte:hover .pfeil {
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.bild {
		position: relative;
	}
	.plakette {
		position: absolute;
		left: var(--abstand-3);
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
	}
	.status {
		top: var(--abstand-3);
	}
	.zeit {
		bottom: var(--abstand-3);
		padding: 4px var(--abstand-3);
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--flaeche) 86%, transparent);
		backdrop-filter: blur(6px);
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--text);
	}
	.inhalt {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3) var(--abstand-4) var(--abstand-3);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.1;
	}
	.kurz {
		margin: 0;
		color: var(--text-leise);
	}
	.fakten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fakten li {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.fakten :global(svg) {
		flex: none;
		color: var(--akzent);
	}
	.plaetze {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		margin-top: var(--abstand-1);
	}
	.frei {
		font-size: 14px;
		font-weight: 700;
	}
	.plaetze.knapp .frei {
		color: var(--zweit-akzent);
	}
	/* Die Zeile „x von y vergeben“ steckt schon in „frei“; der Balken bleibt. */
	.plaetze :global(.text) {
		display: none;
	}
	.fuss {
		margin-top: auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.stand {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: 14px;
		font-weight: 700;
		color: var(--text-leise);
	}
	.stand.angemeldet {
		color: var(--erfolg, var(--akzent));
	}
	.pfeil {
		flex: none;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background: var(--hintergrund);
		color: var(--akzent);
		transition:
			background-color 0.15s ease,
			color 0.15s ease;
	}
</style>
