<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Kulisse from '#lib/components/leitung/Kulisse.svelte';
	import Karte from './Karte.svelte';
	import LagerZeile from './LagerZeile.svelte';
	import MeineKinder from './MeineKinder.svelte';
	import Naechste from './Naechste.svelte';
	import RaumSpalten from './RaumSpalten.svelte';
	import WerkzeugLeiste from './WerkzeugLeiste.svelte';
	import ZuerstErledigen from './ZuerstErledigen.svelte';
	import type { EinzelAufgabe } from '#lib/demo/aufgabenJetzt.svelte.ts';
	import { eigeneGruppen } from '#lib/demo/auswahl.svelte.ts';
	import { materialListe } from '#lib/demo/gruppenstunden.ts';
	import {
		gruppenStaende,
		ideenFuer,
		inTagen,
		kommendeTermine,
		lagerStaende
	} from '#lib/demo/leitungsraum.svelte.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { istGruppenstunde, programmVon } from '#lib/demo/wochenplan.svelte.ts';
	import { demo, glRechtFehlt } from '#lib/demo/zustand.svelte.ts';
	import { formatTag, formatUhrzeit, mehrzahl } from '#lib/format.ts';
	import type { IconName } from '#lib/icons.ts';

	/*
	 * Leitungsraum „Nächste Stunde“ (H9): die kommende Gruppenstunde groß, mit
	 * dem, was dafür noch fehlt, und Ideen zum Anlass. Wer keine Gruppe hat
	 * (reine Minis-Verantwortliche), sieht stattdessen den nächsten Termin.
	 */
	let {
		heute,
		aufgaben,
		onoeffnen,
		oninfo
	}: {
		heute: string;
		aufgaben: EinzelAufgabe[];
		onoeffnen: (t: KalenderTermin) => void;
		oninfo: () => void;
	} = $props();

	const HOECHSTENS = 6;
	const eigene = $derived(new Set(eigeneGruppen().map((g) => g.id)));
	const staende = $derived.by(() => {
		const alle = gruppenStaende(heute).filter((s) => s.naechste);
		// Eigene Gruppen zuerst; die Reihenfolge nach Termin bleibt.
		return [
			...alle.filter((s) => eigene.has(s.gruppe.id)),
			...alle.filter((s) => !eigene.has(s.gruppe.id))
		];
	});
	const wahl = $derived(staende.slice(0, HOECHSTENS));
	let gewaehlt = $state<string | null>(null);
	const stand = $derived(wahl.find((s) => s.gruppe.id === gewaehlt) ?? wahl[0]);
	const termin = $derived(stand?.naechste ?? kommendeTermine(heute)[0]);
	const darfPlanen = $derived(!glRechtFehlt('planen'));
	const darfAnwesenheit = $derived(!glRechtFehlt('anwesenheit'));

	const monat = new Intl.DateTimeFormat('de-AT', { month: 'short' });
	const wochentag = new Intl.DateTimeFormat('de-AT', { weekday: 'long' });

	const programm = $derived(termin ? programmVon(termin) : null);
	const material = $derived.by(() => {
		if (programm?.art !== 'gruppenstunde') return null;
		const idee = demo.gruppenstunden.find((g) => g.id === programm.id);
		return idee ? materialListe(idee, demo.spiele).length : null;
	});
	/** Letzte Info an die Gruppe, wenn sie nach der letzten Stunde kam. */
	const info = $derived.by(() => {
		if (!stand) return null;
		const letzte = demo.termine
			.filter(
				(t) => t.gruppe === stand.gruppe.id && t.start.slice(0, 10) < heute && istGruppenstunde(t)
			)
			.map((t) => t.start)
			.sort()
			.at(-1);
		return (
			demo.infos
				.filter((i) => i.gruppe === stand.gruppe.id && (!letzte || i.zeit > letzte))
				.sort((a, b) => b.zeit.localeCompare(a.zeit))[0] ?? null
		);
	});

	type Schritt = {
		id: string;
		icon: IconName;
		titel: string;
		unter: string;
		stand: 'gut' | 'offen' | 'ruhig';
		tun?: { text: string; pfad?: string; aktion?: () => void };
	};
	const schritte = $derived<Schritt[]>(
		stand && termin
			? [
					{
						id: 'programm',
						icon: 'notebook-pen',
						titel: 'Programm',
						unter: programm ? (programm.titel ?? 'Idee gibt es nicht mehr') : 'Fehlt noch',
						stand: programm ? 'gut' : 'offen',
						tun: programm
							? {
									text: 'Ansehen',
									pfad:
										programm.art === 'gruppenstunde'
											? `/gruppenstunden/${programm.id}`
											: `/spielgeschichten/${programm.id}`
								}
							: darfPlanen
								? { text: 'Planen', aktion: () => onoeffnen(termin) }
								: undefined
					},
					{
						id: 'material',
						icon: 'backpack',
						titel: 'Material',
						unter: programm
							? material === null
								? 'Steht beim Programm'
								: material === 0
									? 'Nichts nötig'
									: `${mehrzahl(material, 'Sache', 'Sachen')} auf der Liste`
							: 'Kommt mit dem Programm',
						stand: 'ruhig'
					},
					{
						id: 'info',
						icon: 'mail',
						titel: 'Info an Familien',
						unter: info ? `Zuletzt ${formatTag(info.zeit)}` : 'Seit der letzten Stunde keine',
						stand: info ? 'gut' : 'ruhig',
						tun: darfPlanen ? { text: 'Schreiben', aktion: oninfo } : undefined
					},
					{
						id: 'letzte',
						icon: 'user-check',
						titel: 'Letzte Stunde',
						unter: stand.letzteOffen
							? `Wer war da? ${formatTag(stand.letzteOffen.start)}`
							: stand.hatVergangene
								? 'Anwesenheit eingetragen'
								: 'Noch keine gehalten',
						stand: stand.letzteOffen ? 'offen' : stand.hatVergangene ? 'gut' : 'ruhig',
						tun:
							stand.letzteOffen && darfAnwesenheit
								? { text: 'Eintragen', pfad: `/leitung/gruppe?gruppe=${stand.gruppe.id}` }
								: undefined
					}
				]
			: []
	);
	const ideen = $derived(
		stand && termin && !programm ? ideenFuer(termin.start.slice(0, 10), stand.gruppe) : []
	);
	const lager = $derived(lagerStaende().slice(0, 1));
</script>

<RaumSpalten>
	{#snippet links()}
		{#if wahl.length > 1}
			<div class="gruppen" role="group" aria-label="Gruppe">
				{#each wahl as s (s.gruppe.id)}
					<button type="button" aria-pressed={s === stand} onclick={() => (gewaehlt = s.gruppe.id)}
						><strong>{s.gruppe.name}</strong>
						{formatTag(s.naechste!.start).replace(/^.*?, /, '')}
						{#if s.naechste!.programm}<Icon name="check" groesse={16} /><span class="unsichtbar"
								>, Programm steht</span
							>{/if}</button
					>
				{/each}
				{#if staende.length > HOECHSTENS}<a href={resolve('/leitung/gruppe')}
						>Alle {staende.length}</a
					>{/if}
			</div>
		{/if}
		<section class="buehne" aria-labelledby="stunde-titel">
			<div class="bild" aria-hidden="true"><Kulisse /></div>
			{#if termin}
				<div class="kopf">
					<span class="blatt" aria-hidden="true">
						<span>{monat.format(new Date(termin.start))}</span>
						<strong>{Number(termin.start.slice(8, 10))}</strong>
						<small>{wochentag.format(new Date(termin.start))}</small>
					</span>
					<h2 id="stunde-titel">{termin.titel}</h2>
					<p>
						<span class="unsichtbar">{formatTag(termin.start)}, </span>{[
							formatUhrzeit(termin.start),
							termin.ort,
							stand ? mehrzahl(stand.kinder, 'Kind', 'Kinder') : '',
							inTagen(termin.start.slice(0, 10), heute)
						]
							.filter(Boolean)
							.join(' · ')}
					</p>
				</div>
				{#if schritte.length > 0}
					<ul class="schritte">
						{#each schritte as s (s.id)}
							<li class={s.stand}>
								<Icon name={s.stand === 'gut' ? 'circle-check' : s.icon} groesse={24} />
								<span class="text"><strong>{s.titel}</strong><span>{s.unter}</span></span>
								{#if s.tun?.pfad}
									<a href={resolve(s.tun.pfad as '/')} aria-label="{s.tun.text}: {s.titel}"
										>{s.tun.text}</a
									>
								{:else if s.tun?.aktion}
									<button
										type="button"
										aria-haspopup="dialog"
										aria-label="{s.tun.text}: {s.titel}"
										onclick={s.tun.aktion}>{s.tun.text}</button
									>
								{/if}
							</li>
						{/each}
					</ul>
				{:else}
					<button
						class="detail"
						type="button"
						aria-haspopup="dialog"
						onclick={() => onoeffnen(termin)}>Termin ansehen</button
					>
				{/if}
				{#if ideen.length > 0}
					<div class="ideen-kopf">
						<h3>Ideen dafür</h3>
						<a href={resolve('/gruppenstunden')}>Mehr in der Ideenkiste</a>
					</div>
					<ul class="ideen">
						{#each ideen as { idee, anlass } (idee.id)}
							<li>
								<a href={resolve('/gruppenstunden/[id]', { id: idee.id })}>
									<Icon name={idee.art === 'basteln' ? 'scissors' : 'notebook-pen'} groesse={20} />
									<span class="text"
										><strong>{idee.titel}</strong><span>{anlass} · {idee.dauer} Min.</span></span
									>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			{:else}
				<div class="kopf leer">
					<h2 id="stunde-titel">Noch nichts geplant</h2>
					<p>Leg im Kalender den nächsten Termin an.</p>
				</div>
				<a class="detail" href={resolve('/kalender')}>Zum Kalender</a>
			{/if}
		</section>
	{/snippet}
	{#snippet unten()}
		<WerkzeugLeiste />
		<MeineKinder {heute} />
	{/snippet}
	{#snippet rechts()}
		<ZuerstErledigen {aufgaben} />
		<div class="bald">
			<Naechste {heute} titel="Außerdem bald" streifen={false} ohne={termin?.id} {onoeffnen} />
		</div>
		{#if lager.length > 0}
			<Karte
				titel="Lager"
				weg={{ text: 'Organisation', pfad: `/aktionen/${lager[0].id}/organisation` }}
			>
				<LagerZeile lager={lager[0]} />
			</Karte>
		{/if}
	{/snippet}
</RaumSpalten>

<style>
	.gruppen {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.gruppen button,
	.gruppen a {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
		cursor: pointer;
	}
	.gruppen button:hover {
		border-color: var(--akzent);
	}
	.gruppen button[aria-pressed='true'] {
		background: var(--akzent);
		border-color: var(--akzent);
		color: var(--akzent-text);
	}
	.buehne {
		container-type: inline-size;
		min-width: 0;
		overflow: hidden;
		padding-bottom: var(--abstand-4);
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
	}
	.bild {
		position: relative;
		height: 112px;
		overflow: hidden;
		background: linear-gradient(var(--flaeche-zart), var(--akzent-hell));
	}
	/* Dasselbe Dorf wie hinter der Seite, hier als Ausschnitt in der Karte. */
	.bild :global(.kulisse) {
		position: absolute;
		z-index: 0;
		left: 0;
		bottom: 0;
	}
	.bild :global(.land) {
		translate: none !important;
		width: 100%;
		height: 230px;
		max-height: none;
		aspect-ratio: auto;
	}
	.kopf {
		position: relative;
		min-height: 48px;
		padding: var(--abstand-2) var(--abstand-4) 0 calc(var(--abstand-4) + 92px);
	}
	.kopf.leer {
		padding-left: var(--abstand-4);
	}
	.blatt {
		position: absolute;
		left: var(--abstand-4);
		top: -40px;
		display: flex;
		flex-direction: column;
		width: 78px;
		overflow: hidden;
		border-radius: 14px;
		background: var(--papier);
		color: var(--papier-text);
		text-align: center;
		box-shadow: var(--schatten-schwebend);
	}
	.blatt span {
		padding: 3px 0;
		background: var(--farbe-wappen-rot);
		color: #fff;
		font-size: var(--text-klein);
		font-weight: 700;
	}
	.blatt strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 34px;
		line-height: 1.1;
	}
	.blatt small {
		padding-bottom: 5px;
		font-size: var(--text-etikett);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 24px;
		line-height: 1.15;
		overflow-wrap: break-word;
		hyphens: auto;
	}
	.kopf p {
		margin: 2px 0 0;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0 var(--abstand-4);
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 6px;
	}
	.schritte {
		margin-top: var(--abstand-4);
	}
	.schritte li {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
		box-sizing: border-box;
		padding: 4px var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
	}
	.schritte .offen {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.schritte .gut {
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
	}
	.text {
		flex: 1;
		min-width: 0;
		font-size: var(--text-klein);
		line-height: 1.35;
		color: var(--text-leise);
		overflow-wrap: anywhere;
	}
	.offen .text {
		color: var(--hinweis-text);
	}
	.text strong {
		display: block;
		font-size: var(--text-lesen);
		color: var(--text);
	}
	.schritte a,
	.schritte button,
	.ideen-kopf a,
	.detail {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		text-align: left;
		text-decoration: underline;
		text-underline-offset: 3px;
		color: var(--text-stark);
		cursor: pointer;
	}
	.detail {
		margin: var(--abstand-2) var(--abstand-4) 0;
	}
	.ideen-kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 var(--abstand-3);
		margin: var(--abstand-3) var(--abstand-4) 0;
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 20px;
	}
	.ideen a {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 52px;
		padding: 0 var(--abstand-2);
		border-radius: var(--radius-klein);
		color: var(--text-stark);
		text-decoration: none;
	}
	.ideen a:hover {
		background: var(--akzent-hell);
	}
	.ideen :global(svg),
	.schritte :global(svg) {
		flex: none;
	}
	@container (max-width: 310px) {
		h2 {
			font-size: 20px;
		}
	}
	@container (min-width: 620px) {
		.bild {
			height: 150px;
		}
		h2 {
			font-size: 28px;
		}
		.schritte {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 10px;
		}
		.schritte li {
			flex-direction: column;
			align-items: flex-start;
			gap: var(--abstand-1);
			padding: 14px 14px 4px;
		}
		.ideen {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
