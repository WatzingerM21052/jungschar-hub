<script lang="ts">
	import { datumsAbriss, schlussText, zeitraumText } from '#lib/aktionDatum.ts';
	import AktionsBild from '#lib/components/AktionsBild.svelte';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { resolve } from '$app/paths';
	import { design } from '#lib/darstellung/designs.svelte.ts';
	import { aktionStatus, angemeldetZahl } from '#lib/demo/aktionAnmeldungen.svelte.ts';
	import { statusText, type AktionDetail, type AnmeldeStatus } from '#lib/demo/aktionen.ts';
	import AktionKarte from './AktionKarte.svelte';

	/*
	 * Eine Aktion in der Liste, in der Kartenform aus den Einstellungen. Die
	 * Vorschau beim Anlegen zeigt dieselbe Karte.
	 */
	let {
		aktion,
		heute,
		dabei = ''
	}: { aktion: AktionDetail; heute: string; dabei?: string } = $props();

	// Status als Icon + Farbe + Wort (Feedback „kompakt und optisch“).
	const STATUS_ICON: Record<AnmeldeStatus, 'circle-check' | 'triangle-alert' | 'clock' | 'lock'> = {
		offen: 'circle-check',
		'fast-voll': 'triangle-alert',
		warteliste: 'clock',
		geschlossen: 'lock'
	};

	/*
	 * Plätze-Zeile, gleich in allen drei Kartenformen. Nach Anmeldeschluss
	 * (User 6.12.) das Ergebnis statt „frei“: „frei“ klänge, als könnte man
	 * sich noch anmelden.
	 */
	function plaetzeText(): string {
		if (status === 'geschlossen')
			return frei === 0
				? `Ausgebucht · ${aktion.plaetze} von ${aktion.plaetze}`
				: `${angemeldetZahl(aktion)} von ${aktion.plaetze} dabei`;
		if (frei === 0) return 'Ausgebucht';
		if (frei <= 5) return `Nur noch ${frei} ${frei === 1 ? 'Platz' : 'Plätze'} frei`;
		return `${frei} Plätze frei`;
	}
	// Kartenform aus den Einstellungen (User 6.12.): B „Eintrittskarte“ ist Standard.
	const form = $derived(design('aktionen'));
	const status = $derived(aktionStatus(aktion, heute));
	const frei = $derived(Math.max(0, aktion.plaetze - angemeldetZahl(aktion)));
	const knapp = $derived(status !== 'geschlossen' && frei > 0 && frei <= 5);
	const datum = $derived(datumsAbriss(aktion));
</script>

<div class="platz">
	{#if form !== 'ticket'}
		<AktionKarte
			{aktion}
			{form}
			{status}
			statusIcon={STATUS_ICON[status]}
			{dabei}
			plaetzeText={plaetzeText()}
			{knapp}
		/>
	{:else}
		<!--
		Aktionen-Karten B „Eintrittskarte“ (User 5.12., Entwurf A/B/C): Bild, Inhalt
		und ein Abriss mit Datum und Frist. Die Kerben sind echt ausgestanzt (mask).
		Schmal liegt der Abriss unten, ab 540 px Kartenbreite rechts.
	-->
		<a
			class="ticket theme-karte"
			class:beendet={status === 'geschlossen'}
			href={resolve('/aktionen/[id]', { id: aktion.id })}
		>
			<div class="bild"><AktionsBild motiv={aktion.motiv} /></div>
			<div class="inhalt">
				<span class="status {status}"
					><Icon name={STATUS_ICON[status]} groesse={16} />{statusText[status]}</span
				>
				<h2>{aktion.titel}</h2>
				{#if aktion.kurz}<p class="kurz">{aktion.kurz}</p>{/if}
				<ul class="fakten">
					<li><Icon name="map-pin" groesse={16} />{aktion.ort}</li>
					{#if aktion.fuer}<li><Icon name="users" groesse={16} />{aktion.fuer}</li>{/if}
				</ul>
				<div class="unten">
					{#if dabei}
						<span class="dabei"><Icon name="circle-check" groesse={16} />{dabei}</span>
					{/if}
					<!--
					Nach Anmeldeschluss (User 6.12.) das Ergebnis statt „frei“: „frei“
					klänge, als könnte man sich noch anmelden.
				-->
					<div class="plaetze" class:knapp>
						<span class="frei">{plaetzeText()}</span>
						<Fortschritt angemeldet={angemeldetZahl(aktion)} plaetze={aktion.plaetze} />
					</div>
				</div>
			</div>
			<div class="abriss">
				<span class="datum" aria-label={zeitraumText(aktion)}>
					{#if datum.oben}<span class="klein" aria-hidden="true">{datum.oben}</span>{/if}
					<span class="gross" aria-hidden="true">{datum.gross}</span>
					{#if datum.unten}<span class="klein" aria-hidden="true">{datum.unten}</span>{/if}
				</span>
				<span class="frist"
					>{status === 'geschlossen' ? 'Anmeldung war bis' : 'Anmeldung bis'}
					<span class="ohne-umbruch">{schlussText(aktion)}</span></span
				>
			</div>
		</a>
	{/if}
</div>

<style>
	.platz {
		height: 100%;
		container-type: inline-size;
	}
	.ticket {
		/* Höhe des Abrisses unten (schmal), daran hängen die Kerben. */
		--abriss-hoehe: 68px;
		--abriss-breite: 124px;
		--kerbe: 12px;
		height: 100%;
		display: flex;
		flex-direction: column;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-blatt-b);
		color: var(--text);
		text-decoration: none;
		overflow: hidden;
		transition: border-color 0.15s ease;
		/* Kerben links und rechts an der Abrisslinie, echt ausgestanzt. */
		--kerben:
			radial-gradient(
				circle var(--kerbe) at 0 calc(100% - var(--abriss-hoehe)),
				#0000 calc(var(--kerbe) - 0.5px),
				#000 var(--kerbe)
			),
			radial-gradient(
				circle var(--kerbe) at 100% calc(100% - var(--abriss-hoehe)),
				#0000 calc(var(--kerbe) - 0.5px),
				#000 var(--kerbe)
			);
		-webkit-mask: var(--kerben);
		-webkit-mask-composite: source-in;
		mask: var(--kerben);
		mask-composite: intersect;
	}
	/* Karten ohne Schatten (Rework P1): Hover nur über die Randfarbe, keine Bewegung. */
	.ticket:hover {
		border-color: var(--akzent);
	}
	.ticket:focus-visible {
		outline: 3px solid var(--akzent);
		outline-offset: 2px;
	}
	.bild {
		height: 150px;
		overflow: hidden;
	}
	.bild :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.inhalt {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3) var(--abstand-4);
	}
	.status {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.status.offen {
		color: var(--erfolg);
	}
	.status.fast-voll {
		color: var(--hinweis-text);
	}
	.status.warteliste {
		color: var(--warnung);
	}
	.status.geschlossen {
		color: var(--text-leise);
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
		flex-wrap: wrap;
		gap: 2px var(--abstand-4);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.fakten li {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.fakten :global(svg) {
		flex: none;
		color: var(--zweit-akzent);
	}
	.unten {
		margin-top: auto;
		display: grid;
		gap: var(--abstand-2);
		padding-top: var(--abstand-1);
	}
	.dabei {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--erfolg);
	}
	.plaetze {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	.frei {
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.plaetze.knapp .frei {
		color: var(--hinweis-text);
	}
	/* Die Zeile „x von y vergeben“ steckt schon in „frei“; der Balken bleibt. */
	.plaetze :global(.text) {
		display: none;
	}
	/* Abriss: schmal eine Leiste unten (Datum links, Frist rechts). */
	.abriss {
		flex: none;
		height: var(--abriss-hoehe);
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-3);
		padding: 0 var(--abstand-4);
		border-top: 2px dashed color-mix(in srgb, var(--zweit-akzent) 35%, var(--flaeche));
		background: color-mix(in srgb, var(--farbe-ocker-hell) 45%, var(--flaeche));
	}
	.datum {
		flex: none;
		white-space: nowrap;
		display: flex;
		align-items: baseline;
		gap: var(--abstand-2);
	}
	.klein {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.14em;
		color: var(--farbe-ocker-dunkel);
	}
	.gross {
		font-family: var(--schrift-anzeige);
		font-size: 26px;
		line-height: 1;
	}
	.ohne-umbruch {
		white-space: nowrap;
	}
	.frist {
		font-size: var(--text-klein);
		color: var(--text-leise);
		text-align: right;
	}
	/* Anmeldung vorbei: zurückgenommen, Bild halb entsättigt. */
	.beendet {
		background: color-mix(in srgb, var(--flaeche) 80%, var(--hintergrund));
	}
	.beendet .bild {
		filter: grayscale(0.55);
	}
	.beendet .abriss {
		background: color-mix(in srgb, var(--hintergrund) 70%, var(--flaeche));
	}

	/* Breit (Karte ≥ 540 px): quer, Abriss rechts, Kerben oben und unten. */
	@container (min-width: 540px) {
		.ticket {
			display: grid;
			grid-template-columns: 190px minmax(0, 1fr) var(--abriss-breite);
			--kerben:
				radial-gradient(
					circle var(--kerbe) at calc(100% - var(--abriss-breite)) 0,
					#0000 calc(var(--kerbe) - 0.5px),
					#000 var(--kerbe)
				),
				radial-gradient(
					circle var(--kerbe) at calc(100% - var(--abriss-breite)) 100%,
					#0000 calc(var(--kerbe) - 0.5px),
					#000 var(--kerbe)
				);
		}
		.bild {
			height: auto;
			min-height: 220px;
		}
		.abriss {
			height: auto;
			flex-direction: column;
			justify-content: center;
			gap: var(--abstand-3);
			padding: var(--abstand-3) var(--abstand-2);
			border-top: 0;
			border-left: 2px dashed color-mix(in srgb, var(--zweit-akzent) 35%, var(--flaeche));
			text-align: center;
		}
		.datum {
			flex-direction: column;
			align-items: center;
			gap: 4px;
		}
		.gross {
			font-size: 30px;
		}
		.frist {
			text-align: center;
			font-size: var(--text-etikett);
			line-height: 1.3;
		}
	}
</style>
