<script lang="ts">
	import { angemeldetZahl } from '#lib/demo/aktionAnmeldungen.svelte.ts';
	import { resolve } from '$app/paths';
	import { kalenderblatt, schlussText, zeitraumText } from '#lib/aktionDatum.ts';
	import AktionsBild from '#lib/components/AktionsBild.svelte';
	import Fortschritt from '#lib/components/Fortschritt.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { statusText, type AktionDetail, type AnmeldeStatus } from '#lib/demo/aktionen.ts';

	/*
	 * Aktionen-Karten A „Bühne“ und C „Programmheft“ (User 5.12., Entwurf A/B/C):
	 * wählbar unter Einstellungen → Designs. Standard bleibt B „Eintrittskarte“
	 * direkt in `routes/aktionen`. Gleiche Daten, andere Bühne:
	 * - A: großes Motiv, Kalenderblatt mit dem Datum, Titel in der Anzeigeschrift
	 * - C: Bild im Rundbogen, feiner Ockerrahmen, alles mittig wie eine Einladung
	 */
	let {
		aktion,
		form,
		status,
		statusIcon,
		dabei,
		plaetzeText,
		knapp
	}: {
		aktion: AktionDetail;
		form: 'buehne' | 'heft';
		status: AnmeldeStatus;
		statusIcon: 'circle-check' | 'triangle-alert' | 'clock' | 'lock';
		/** „Lena angemeldet“, leer ohne eigene Kinder. */
		dabei: string;
		/** „17 Plätze frei“, „Ausgebucht · 30 von 30“ … */
		plaetzeText: string;
		knapp: boolean;
	} = $props();

	const blatt = $derived(kalenderblatt(aktion));
	const beendet = $derived(status === 'geschlossen');
	const frist = $derived(
		`${beendet ? 'Anmeldung war bis' : 'Anmeldung bis'} ${schlussText(aktion)}`
	);
</script>

<a class={['karte', form, { beendet }]} href={resolve('/aktionen/[id]', { id: aktion.id })}>
	{#if form === 'buehne'}
		<div class="motiv">
			<AktionsBild motiv={aktion.motiv} />
			<span class="status {status}"
				><Icon name={statusIcon} groesse={16} />{statusText[status]}</span
			>
			<span class="blatt" aria-label={zeitraumText(aktion)}>
				{#if blatt.monat}<span class="monat" aria-hidden="true">{blatt.monat}</span>{/if}
				<span class="tag" aria-hidden="true">{blatt.tag}</span>
				{#if blatt.jahr}<span class="jahr" aria-hidden="true">{blatt.jahr}</span>{/if}
			</span>
		</div>
		<div class="inhalt">
			<h2>{aktion.titel}</h2>
			<p class="kurz">{aktion.kurz}</p>
			<ul class="fakten">
				<li><Icon name="map-pin" groesse={16} />{aktion.ort}</li>
				<li><Icon name="users" groesse={16} />{aktion.fuer}</li>
			</ul>
			<div class="plaetze" class:knapp>
				<span class="frei">{plaetzeText}</span>
				<Fortschritt angemeldet={angemeldetZahl(aktion)} plaetze={aktion.plaetze} />
			</div>
			<div class="fuss">
				{#if dabei}
					<span class="dabei"><Icon name="circle-check" groesse={16} />{dabei}</span>
				{:else}
					<span class="frist"><Icon name="clock" groesse={16} />{frist}</span>
				{/if}
				<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse={18} /></span>
			</div>
		</div>
	{:else}
		<div class="rahmen">
			<div class="bogen"><AktionsBild motiv={aktion.motiv} /></div>
			<span class="datum">{zeitraumText(aktion).toUpperCase()}</span>
			<h2>{aktion.titel}</h2>
			<span class="zier" aria-hidden="true"
				><i></i><svg width="12" height="12" viewBox="0 0 12 12"
					><path d="M6 0l1.6 4.4L12 6 7.6 7.6 6 12 4.4 7.6 0 6l4.4-1.6z" fill="currentColor" /></svg
				><i></i></span
			>
			<p class="kurz">{aktion.kurz}</p>
			<p class="fakten">{aktion.ort}<br />{aktion.fuer}</p>
			<span class="pille {status}" class:knapp
				><Icon name={statusIcon} groesse={16} />{beendet ? 'Beendet' : statusText[status]} · {plaetzeText}</span
			>
			<div class="fuss">
				{#if dabei}
					<span class="dabei">{dabei}</span>
				{:else}
					<span>{frist}</span>
				{/if}
				<span class="mehr">Ansehen<Icon name="chevron-right" groesse={16} /></span>
			</div>
		</div>
	{/if}
</a>

<style>
	.karte {
		display: flex;
		flex-direction: column;
		height: 100%;
		box-sizing: border-box;
		border: 1px solid var(--farbe-linie);
		border-radius: 26px;
		background: var(--flaeche);
		color: var(--text);
		text-decoration: none;
		overflow: hidden;
		transition: border-color 0.15s ease;
	}
	.karte:hover {
		border-color: var(--akzent);
	}
	.karte:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 3px;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 27px;
		line-height: 1.1;
		overflow-wrap: anywhere;
	}
	.kurz {
		margin: 0;
		font-size: var(--text-lesen);
		line-height: 1.45;
		color: var(--text-leise);
	}
	.status.offen,
	.pille.offen {
		color: var(--erfolg);
	}
	.status.fast-voll,
	.pille.fast-voll {
		color: var(--hinweis-text);
	}
	.status.warteliste,
	.pille.warteliste {
		color: var(--warnung);
	}
	.status.geschlossen,
	.pille.geschlossen {
		color: var(--text-leise);
	}
	.dabei {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		font-weight: 700;
		color: var(--erfolg);
	}
	.beendet :global(.aktionsbild) {
		filter: grayscale(0.55);
	}

	/* A „Bühne“ */
	.motiv {
		position: relative;
	}
	.motiv :global(.aktionsbild) {
		aspect-ratio: auto;
		height: 220px;
	}
	.status {
		position: absolute;
		right: 14px;
		top: 14px;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 5px 10px 5px 7px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--flaeche) 90%, transparent);
		color: var(--text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.blatt {
		position: absolute;
		left: 20px;
		bottom: -30px;
		min-width: 78px;
		display: grid;
		border: 1px solid #e3d6bd;
		border-radius: 14px;
		background: var(--flaeche);
		overflow: hidden;
		text-align: center;
	}
	.monat {
		padding: 4px 6px;
		background: var(--zweit-akzent);
		color: var(--akzent-text);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.12em;
	}
	.tag {
		padding: 8px 8px 4px;
		font-family: var(--schrift-anzeige);
		font-size: 24px;
		line-height: 1;
		white-space: nowrap;
	}
	.jahr {
		padding-bottom: 7px;
		font-size: var(--text-etikett);
		font-weight: 500;
		color: var(--zweit-text);
	}
	.buehne .inhalt {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 44px 22px 20px;
	}
	.fakten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 6px;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.fakten li {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.fakten :global(svg) {
		flex: none;
		color: var(--zweit-akzent);
	}
	.plaetze {
		display: grid;
		gap: 6px;
		margin-top: auto;
	}
	.frei {
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.plaetze.knapp .frei {
		color: var(--hinweis-text);
	}
	.plaetze :global(.text) {
		display: none;
	}
	.buehne .fuss {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		padding-top: 14px;
		border-top: 1px solid var(--farbe-linie);
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--text-leise);
	}
	.frist {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}
	.pfeil {
		flex: none;
		width: 36px;
		height: 36px;
		display: grid;
		place-items: center;
		border-radius: var(--radius-pille);
		background: var(--akzent-hell);
		color: var(--akzent);
	}
	.karte:hover .pfeil {
		background: var(--akzent);
		color: var(--akzent-text);
	}

	/* C „Programmheft“ */
	.heft {
		padding: 10px;
	}
	.rahmen {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		padding: 16px 18px;
		border: 1px solid #e3d6bd;
		border-radius: 18px;
		text-align: center;
	}
	.bogen {
		width: 100%;
		height: 178px;
		border: 4px solid var(--farbe-ocker-hell);
		border-radius: 120px 120px 10px 10px;
		overflow: hidden;
		box-sizing: border-box;
	}
	.bogen :global(.aktionsbild) {
		aspect-ratio: auto;
		height: 100%;
	}
	.datum {
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.16em;
		color: var(--zweit-text);
	}
	.zier {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 70%;
		color: var(--zweit-akzent);
	}
	.zier i {
		flex: 1;
		height: 1px;
		background: var(--papier-rand);
	}
	.heft .kurz {
		max-width: 300px;
		font-size: var(--text-mittel);
	}
	.heft .fakten {
		display: block;
		font-size: var(--text-klein);
		line-height: 1.6;
	}
	.pille {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 5px 12px 5px 9px;
		border-radius: var(--radius-pille);
		background: var(--flaeche-zart);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.pille.offen {
		background: var(--erfolg-flaeche);
	}
	.pille.knapp,
	.pille.fast-voll {
		background: var(--hinweis-flaeche, #fbeedd);
	}
	.heft .fuss {
		margin-top: auto;
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
		padding-top: 12px;
		border-top: 1px solid var(--farbe-ocker-hell);
		font-size: var(--text-klein);
		color: var(--text-leise);
		text-align: left;
	}
	.mehr {
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-weight: 700;
		color: var(--akzent);
	}
</style>
