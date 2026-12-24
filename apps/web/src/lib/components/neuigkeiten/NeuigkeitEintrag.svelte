<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import { aktionsBild, albumBild } from '#lib/bilder.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { neuigkeitIcon, type Neuigkeit } from '#lib/neuigkeiten.ts';

	/*
	 * Neue Aktion oder neues Album in den Neuigkeiten (User 6.12.). Ohne
	 * „Gelesen“: das gibt es nur bei Infos der Leitung. Formen je Design:
	 * - „karte“: Zeitleiste, Text links, Bild rechts (schmal: Bild oben)
	 * - „zeile“: Erst das Neue, kleines Bild, eine Zeile
	 * - „ticket“ / „foto“: Anschlagbrett, Aktion als Eintrittskarte, Album als Foto
	 */
	let {
		n,
		form,
		wann,
		ungelesen = false
	}: {
		n: Neuigkeit;
		/** Ungelesener Elternbrief: kleiner Punkt und „Neu“. */
		ungelesen?: boolean;
		form: 'karte' | 'zeile' | 'ticket' | 'foto';
		/** Datum als Text, z. B. „Di., 1. Dez.“ */
		wann: string;
	} = $props();

	const roh = $derived(n.id.slice(n.id.indexOf(':') + 1));
	const bild = $derived(
		asset(
			(n.bild ?? (n.art === 'aktion' ? aktionsBild(roh) : albumBild(roh))) as Parameters<
				typeof asset
			>[0]
		)
	);
	const artText = $derived(
		n.art === 'aktion' ? 'Neue Aktion' : n.art === 'brief' ? 'Elternbrief' : 'Neues Album'
	);
	const titel = $derived(n.titel.replace(/^Neues Album: /, ''));
</script>

<a
	class={['eintrag', form, n.art, { 'hell-bleiben': form === 'ticket' || form === 'foto' }]}
	href={resolve(n.pfad as '/')}
>
	<span class="bild"><img src={bild} alt="" loading="lazy" /></span>
	<span class="text">
		{#if form !== 'foto'}
			<span class="art"
				><Icon name={neuigkeitIcon[n.art]} groesse={16} />{artText}{#if ungelesen}<span class="neu"
						>Neu</span
					>{/if}</span
			>
		{/if}
		<strong>{titel}</strong>
		<span class="unter">{n.unter}{form === 'zeile' || form === 'foto' ? ` · ${wann}` : ''}</span>
	</span>
	{#if form === 'zeile'}
		<span class="pfeil" aria-hidden="true"><Icon name="chevron-right" groesse={18} /></span>
	{/if}
</a>

<style>
	.neu {
		margin-left: 6px;
		padding: 1px 7px;
		border-radius: 999px;
		background: var(--akzent);
		color: var(--akzent-text);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.02em;
	}
	.eintrag {
		display: grid;
		color: var(--text);
		text-decoration: none;
		min-width: 0;
		overflow: hidden;
	}
	.eintrag:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	/* Dunkel (Sichtung 8.12.): taghelle Szenen gedämpft, auf Papier wie hell. */
	:global(:root[data-modus='dunkel']) .bild img {
		filter: brightness(0.78) saturate(1.12);
	}
	:global(:root[data-modus='dunkel'] .hell-bleiben) .bild img {
		filter: none;
	}
	.bild {
		display: block;
		background: var(--flaeche-zart);
		overflow: hidden;
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.text {
		display: grid;
		align-content: center;
		gap: 3px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.art {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.aktion .art {
		color: var(--zweit-text);
	}
	.album .art {
		color: var(--akzent);
	}
	strong {
		font-size: var(--text-h3);
		line-height: 1.25;
	}
	.unter {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}

	/* Zeitleiste: Karte mit Bild rechts. */
	.karte {
		grid-template-columns: minmax(0, 1fr) 168px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	.karte .text {
		padding: var(--abstand-3) var(--abstand-4);
	}
	.karte .bild {
		order: 2;
		position: relative;
		min-height: 104px;
	}
	.karte .bild img {
		position: absolute;
		inset: 0;
	}
	.karte:hover {
		border-color: var(--akzent);
	}
	@container neuigkeiten (max-width: 520px) {
		.karte {
			grid-template-columns: minmax(0, 1fr);
		}
		.karte .bild {
			order: -1;
			aspect-ratio: 3 / 1;
			min-height: 0;
			max-width: 100%;
		}
		.karte .bild img {
			position: static;
		}
	}

	/* Erst das Neue: kompakte Zeile. */
	.zeile {
		grid-template-columns: 56px minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 64px;
		padding: var(--abstand-2) var(--abstand-4);
	}
	.zeile .bild {
		width: 56px;
		height: 42px;
		border-radius: var(--radius-klein, 8px);
	}
	.zeile .art {
		display: none;
	}
	.zeile strong {
		font-size: var(--text-lesen);
	}
	.zeile:hover {
		background: var(--flaeche-zart);
	}
	.pfeil {
		display: flex;
		color: var(--akzent);
	}

	/* Anschlagbrett: Aktion als Eintrittskarte. */
	.ticket {
		position: relative;
		grid-template-columns: 112px minmax(0, 1fr);
		border: 1px solid var(--papier-rand);
		border-radius: 10px;
		background: var(--papier);
		box-shadow: 0 10px 18px rgba(21, 40, 42, 0.1);
	}
	.ticket::after {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		left: 112px;
		border-left: 2px dashed var(--papier-rand);
	}
	.ticket .bild {
		min-height: 112px;
	}
	.ticket .text {
		padding: var(--abstand-3) var(--abstand-3) var(--abstand-3) var(--abstand-4);
	}

	/* Anschlagbrett: Album als Foto mit Klebestreifen. */
	.foto {
		position: relative;
		overflow: visible;
		padding: 10px 10px 14px;
		border-radius: 3px;
		background: var(--papier);
		box-shadow: 0 10px 18px rgba(21, 40, 42, 0.14);
	}
	.foto::before {
		content: '';
		position: absolute;
		top: -9px;
		left: 50%;
		width: 84px;
		height: 22px;
		margin-left: -42px;
		border-radius: 2px;
		background: rgba(253, 198, 56, 0.55);
	}
	.foto .bild {
		aspect-ratio: 8 / 5;
		max-width: 100%;
		border-radius: 2px;
	}
	.foto .text {
		padding-top: 10px;
	}
	.foto strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 21px;
	}
</style>
