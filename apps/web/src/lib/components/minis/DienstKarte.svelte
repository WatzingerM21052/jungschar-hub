<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { wochenZeitraumLang } from '#lib/demo/minis.ts';
	import { abstandText, dranTitel, wannText, type Dran } from '#lib/minis/dran.ts';

	/*
	 * „Du bist dran“ (Rework P9e, Spez. §1): eine Karte für Startseite und
	 * „Meine Wochen“. Hervorgehoben nur, solange die eigene Woche läuft; die
	 * Überschrift und das Icon sagen dasselbe wie die Farbe.
	 */
	let {
		dran,
		namen = [],
		heute,
		href,
		children
	}: {
		dran: Dran;
		/** Vornamen der eigenen Minis der Woche; leer = du-Anrede. */
		namen?: string[];
		/** Stichtag (ISO-Tag). */
		heute: string;
		/** Vorhanden: Link „Zu den Dienstwochen“ am Fuß der Karte. */
		href?: string;
		/** Aktionen der Seite, z. B. die Gottesdienste mit „… kann nicht“. */
		children?: Snippet;
	} = $props();

	const uid = $props.id();
	const titel = $derived(dranTitel(dran, namen));
</script>

{#if dran.zustand !== 'keine' || dran.vertretung}
	<section
		class="dienstkarte"
		class:laeuft={dran.zustand === 'laeuft'}
		aria-labelledby="{uid}-titel"
	>
		{#if dran.zustand === 'laeuft'}
			<div class="kopf">
				<span class="zeichen" aria-hidden="true"><Icon name="minis" groesse={22} /></span>
				<h2 class="titel" id="{uid}-titel">{titel}</h2>
			</div>
			<p class="gross">{wannText(dran.naechster.start, heute)}</p>
			<p class="wo">{dran.naechster.titel} · {dran.naechster.ort}</p>
			{#if !children && dran.weitere.length}
				<ul class="weitere" aria-label="Weitere Gottesdienste dieser Woche">
					{#each dran.weitere as g (g.id)}
						<li>{wannText(g.start, heute)} · {g.titel}</li>
					{/each}
				</ul>
			{/if}
		{:else if dran.zustand === 'davor'}
			<span class="ueber" id="{uid}-titel">{titel}</span>
			<h2 class="zeitraum">{wochenZeitraumLang(dran.woche.beginn)}</h2>
			<p class="wo">
				<!-- Mit eigener Liste der Seite (children) steht der erste Gottesdienst schon darunter. -->
				{abstandText(dran.tageBis)}{dran.erster && !children
					? ` · erster Gottesdienst: ${wannText(dran.erster.start, heute)}`
					: ''}
			</p>
			{#if dran.woche.alle}
				<p class="leise">Woche für alle: Wir bitten alle Minis zu ministrieren.</p>
			{/if}
		{:else if dran.zustand === 'geschafft'}
			<h2 class="titel ruhig" id="{uid}-titel">{titel}</h2>
			{#if dran.danach}
				<p class="leise">Nächste Dienstwoche: {wochenZeitraumLang(dran.danach.beginn)}</p>
			{/if}
		{:else}
			<span class="ueber" id="{uid}-titel">{titel}</span>
		{/if}

		{#if dran.vertretung}
			<p class="leise">
				Vertretung: {wannText(dran.vertretung.start, heute)} · {dran.vertretung.titel}
			</p>
		{/if}

		{@render children?.()}

		{#if href}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href kommt fertig aufgelöst -->
			<a class="weiter" {href}>Zu den Dienstwochen <Icon name="chevron-right" groesse="1em" /></a>
		{/if}
	</section>
{/if}

<style>
	.dienstkarte {
		background: var(--flaeche);
		border: 2px solid transparent;
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		min-width: 0;
	}
	/* Läuft die eigene Woche: gelbe Fläche und kräftiger Rand, dazu Icon und Überschrift. */
	.dienstkarte.laeuft {
		background: var(--hinweis-flaeche);
		border-color: var(--akzent);
	}
	.kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.zeichen {
		display: inline-flex;
		color: var(--akzent);
		flex: none;
	}
	.ueber {
		font-size: var(--text-ueberzeile, var(--text-klein));
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--akzent);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	.titel.ruhig {
		font-size: var(--text-h3, 20px);
	}
	p {
		margin: 0;
	}
	.gross {
		font-size: var(--text-h2);
		font-weight: 700;
		line-height: 1.15;
	}
	.wo {
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
		font-size: 14px;
	}
	.weitere {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-1);
		color: var(--text-leise);
		font-size: 14px;
	}
	.weiter {
		align-self: flex-start;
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
