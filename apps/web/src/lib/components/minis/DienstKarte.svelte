<script lang="ts">
	import type { Snippet } from 'svelte';
	import Buehne from '#lib/components/Buehne.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { IconName } from '#lib/icons.ts';
	import Namensmarke from '#lib/components/Namensmarke.svelte';
	import { vignetteBild } from '#lib/bilder.ts';
	import { wochenZeitraumLang } from '#lib/demo/minis.ts';
	import { abstandText, dranTitel, wannText, type Dran } from '#lib/minis/dran.ts';

	/*
	 * „Du bist dran“ (Rework P9e, Spez. §1) als Bühne (D3, Spez. §3.1): eine
	 * für Startseite und „Meine Wochen“. Die Texte kommen alle aus
	 * `lib/minis/dran.ts`. Hervorgehoben (Ton `hervor`) nur, solange die
	 * eigene Woche läuft; die Überzeile sagt dasselbe wie die Farbe.
	 *
	 * Bilder zeigen die Lage selbst (Designbild §9.2): markierter Kalender =
	 * du bist dran, Kalender mit Haken = erledigt. Die Überzeile trägt dazu
	 * ein Icon (Farbe + Icon + Wort).
	 *
	 * | Zustand   | Überzeile                    | Titel                    | Vignette                 |
	 * | davor     | calendar-clock, `dranTitel`  | Zeitraum lang            | kalender-dran            |
	 * | läuft     | star, `dranTitel`            | nächster Gottesdienst    | kalender-dran            |
	 * | geschafft | circle-check, „Geschafft“    | `dranTitel`              | kalender-erledigt, klein |
	 * | keine     | –                            | `dranTitel` (Vertretung) | kalender-dran, klein     |
	 *
	 * Die Bühne ist über ihren Titel benannt; `.dienstkarte` mit
	 * `data-zustand` hält sie für Seite und Tests auffindbar.
	 */
	let {
		dran,
		namen = [],
		mitWem = [],
		heute,
		href,
		children,
		aktionen,
		kompakt = false,
		zusatz,
		weitere: weitereKinder,
		team
	}: {
		dran: Dran;
		/** Vornamen der eigenen Minis der Woche; leer = du-Anrede. */
		namen?: string[];
		/** Vornamen der übrigen Minis der Woche (Namensmarken ohne Foto); leer = keine Zeile. */
		mitWem?: string[];
		/** Stichtag (ISO-Tag). */
		heute: string;
		/** Vorhanden: Link „Zu den Dienstwochen“ in der Knopfzeile. */
		href?: string;
		/** Gottesdienste der Woche mit „… kann nicht“ (Seite „Minis“). */
		children?: Snippet;
		/** Weitere Knöpfe der Knopfzeile, z. B. „In meinen Kalender“. */
		aktionen?: Snippet;
		/**
		 * P9f2b §0b.3: kleinerer Titel, kleines Bild, weniger Innenabstand
		 * („Nächste Dienstwoche“ auf /minis). Die Startseite bleibt ohne.
		 */
		kompakt?: boolean;
		/** Unter den Gottesdiensten, z. B. die Karte „Vor dem Dienst“ (Block 1). */
		zusatz?: Snippet;
		/** Am Ende des Inhalts, z. B. „Weitere Kinder (n)“ zum Aufklappen. */
		weitere?: Snippet;
		/** Review S2: Team der Woche, steht in der Überzeile („… · Team 1“). */
		team?: number;
	} = $props();

	const titel = $derived(dranTitel(dran, namen));
	const ueberTitel = $derived(team ? `${titel} · Team ${team}` : titel);

	type Kopf = {
		ueber?: string;
		icon?: IconName;
		titel: string;
		text?: string;
		bild: 'kalender-dran' | 'kalender-erledigt';
		klein?: boolean;
	};
	const kopf = $derived.by((): Kopf => {
		switch (dran.zustand) {
			case 'davor':
				return {
					ueber: ueberTitel,
					icon: 'calendar-clock',
					titel: wochenZeitraumLang(dran.woche.beginn),
					// Mit eigener Liste der Seite (children) steht der erste Gottesdienst schon darunter.
					text: `${abstandText(dran.tageBis)}${
						dran.erster && !children
							? ` · erster Gottesdienst: ${wannText(dran.erster.start, heute)}`
							: ''
					}`,
					bild: 'kalender-dran'
				};
			case 'laeuft':
				return {
					ueber: ueberTitel,
					icon: 'star',
					titel: wannText(dran.naechster.start, heute),
					text: `${dran.naechster.titel} · ${dran.naechster.ort}`,
					bild: 'kalender-dran'
				};
			case 'geschafft':
				return {
					ueber: 'Geschafft',
					icon: 'circle-check',
					titel,
					text: dran.danach
						? `Nächste Dienstwoche: ${wochenZeitraumLang(dran.danach.beginn)}`
						: undefined,
					bild: 'kalender-erledigt',
					klein: true
				};
			case 'keine':
				return { titel, bild: 'kalender-dran', klein: true };
		}
	});
	const woche = $derived(dran.zustand === 'keine' ? undefined : dran.woche);
	const weitere = $derived(dran.zustand === 'laeuft' && !children ? dran.weitere : []);
	const knopfzeile = $derived(!!aktionen || !!href);
	const mitAllen = $derived(!!woche?.alle && dran.zustand !== 'geschafft');
	const mitMarken = $derived(mitWem.length > 0 && dran.zustand !== 'geschafft');
	const hatInhalt = $derived(
		mitAllen ||
			weitere.length > 0 ||
			mitMarken ||
			!!dran.vertretung ||
			!!children ||
			!!zusatz ||
			!!weitereKinder
	);
</script>

{#snippet inhalt()}
	{#if mitAllen}
		<p class="leise">Woche für alle: Wir bitten alle Minis zu ministrieren.</p>
	{/if}
	{#if weitere.length}
		<ul class="weitere" aria-label="Weitere Gottesdienste dieser Woche">
			{#each weitere as g (g.id)}
				<li>{wannText(g.start, heute)} · {g.titel}</li>
			{/each}
		</ul>
	{/if}
	{#if mitMarken}
		<div class="mit-wem">
			<span class="leise">Mit dabei</span>
			<ul class="marken">
				{#each mitWem as vorname, i (i)}
					<li><Namensmarke {vorname} groesse={26} /></li>
				{/each}
			</ul>
		</div>
	{/if}
	{#if dran.vertretung}
		<p class="leise">
			Vertretung: {wannText(dran.vertretung.start, heute)} · {dran.vertretung.titel}
		</p>
	{/if}
	{@render children?.()}
	{@render zusatz?.()}
	{@render weitereKinder?.()}
{/snippet}

{#snippet knoepfe()}
	{@render aktionen?.()}
	{#if href}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href kommt fertig aufgelöst -->
		<a class="weiter" {href}>Zu den Dienstwochen <Icon name="chevron-right" groesse="1em" /></a>
	{/if}
{/snippet}

{#if dran.zustand !== 'keine' || dran.vertretung}
	<div class="dienstkarte" class:kompakt data-zustand={dran.zustand}>
		<Buehne
			ueber={kopf.ueber}
			ueberIcon={kopf.icon}
			titel={kopf.titel}
			text={kopf.text}
			bild={vignetteBild(kopf.bild)}
			bildGroesse={kopf.klein || kompakt ? 'klein' : 'normal'}
			ton={dran.zustand === 'laeuft' ? 'hervor' : 'standard'}
			children={hatInhalt ? inhalt : undefined}
			aktionen={knopfzeile ? knoepfe : undefined}
		/>
	</div>
{/if}

<style>
	.dienstkarte {
		min-width: 0;
	}
	/* Kompakt (P9f2b §0b.3): kleinerer Titel, engerer Rahmen; Bild klein (oben). */
	.kompakt :global(.buehne) {
		padding: var(--abstand-3) var(--abstand-4);
		gap: var(--abstand-2);
	}
	.kompakt :global(.buehne.hervor) {
		padding: calc(var(--abstand-3) - 2px) calc(var(--abstand-4) - 2px);
	}
	.kompakt :global(.buehne .kopf .titel) {
		font-size: var(--text-h2);
	}
	.kompakt :global(.buehne .kopf .text) {
		font-size: var(--text-klein);
	}
	.kompakt :global(.buehne .vignette.klein) {
		width: 48px;
		height: 48px;
	}
	p {
		margin: 0;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.weitere {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-1);
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.mit-wem {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
	}
	.marken {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2) var(--abstand-3);
		min-width: 0;
	}
	.marken li {
		min-width: 0;
	}
	.weiter {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		color: var(--text);
		font-weight: 700;
		text-decoration: underline;
		text-decoration-color: var(--farbe-linie);
		text-underline-offset: 4px;
	}
	.weiter:hover {
		text-decoration-color: var(--akzent);
	}
</style>
