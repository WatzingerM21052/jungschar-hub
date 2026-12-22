<script lang="ts">
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import { gruppenName } from '#lib/demo/gruppenNamen.svelte.ts';
	import {
		buendelSatz,
		istLive,
		nachTag,
		protokollSatz,
		type ProtokollZeile
	} from '#lib/verwaltung/protokoll.ts';
	import type { ProtokollEintrag } from '#lib/verwaltung/modell.ts';

	/*
	 * Zeitleiste des Protokolls (Spez. §6): je Tag eine Überschrift, darunter
	 * die Zeilen an einer senkrechten Linie mit Punkten, keine Tabelle. Heikle
	 * Zeilen tragen die Marke „Heikel“ (Text und Farbe) und einen kräftigeren
	 * Punkt, Routine steht gebündelt („hat 6× …“) und lässt sich aufklappen.
	 * Gemeinsam für die Leitung und die Familie. Mit `stichtag` sind Einträge,
	 * die nicht mehr live sind, als „Archiv“ markiert (Kind-Protokoll).
	 */
	let {
		zeilen,
		leerText = 'Keine Einträge in diesem Zeitraum.',
		stichtag
	}: {
		zeilen: ProtokollZeile[];
		leerText?: string;
		/** Nur im Kind-Protokoll: Einträge vor der Live-Grenze bekommen die Marke „Archiv“. */
		stichtag?: string;
	} = $props();

	const uid = $props.id();
	// Jede Größe passt (Nacht-Durchsicht 6.12.): höchstens 100 Zeilen je Seite;
	// neue Filter liefern neue `zeilen` und beginnen wieder vorne.
	const PRO_SEITE = 100;
	let seite = $state(0);
	$effect(() => {
		void zeilen;
		seite = 0;
	});
	const seiteJetzt = $derived(
		Math.min(seite, Math.max(0, Math.ceil(zeilen.length / PRO_SEITE) - 1))
	);
	const tage = $derived(
		nachTag(zeilen.slice(seiteJetzt * PRO_SEITE, (seiteJetzt + 1) * PRO_SEITE))
	);

	const tagFormat = new Intl.DateTimeFormat('de-AT', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});
	const uhrFormat = new Intl.DateTimeFormat('de-AT', { hour: '2-digit', minute: '2-digit' });

	/** „JJJJ-MM-TT“ → „Samstag, 18. Juli 2026“ (lokales Datum, keine Zeitzonen-Verschiebung). */
	function tagText(tag: string): string {
		const [j, m, t] = tag.split('-').map(Number);
		return tagFormat.format(new Date(j, m - 1, t));
	}
	const uhrzeit = (e: ProtokollEintrag) => uhrFormat.format(new Date(e.zeit));
	const iso = (e: ProtokollEintrag) => new Date(e.zeit).toISOString();

	/** Satz ohne den Namen vorne, damit der Name hervorgehoben stehen kann. */
	function restSatz(e: ProtokollEintrag): string {
		const satz = protokollSatz(e, gruppenName);
		return satz.startsWith(`${e.werName} `) ? satz.slice(e.werName.length + 1) : satz;
	}
	const ausArchiv = (e: ProtokollEintrag) => stichtag !== undefined && !istLive(e, stichtag);

	const anzahlText = (n: number) => `${n} ${n === 1 ? 'Eintrag' : 'Einträge'}`;

	let offen = $state<Record<string, boolean>>({});
	const buendelSchluessel = (z: Extract<ProtokollZeile, { art: 'buendel' }>) =>
		`${z.wer}|${z.aktion}|${z.tag}`;
</script>

{#if tage.length === 0}
	<Leer titel={leerText} />
{:else}
	<div class="zeitleiste">
		{#each tage as t (t.tag)}
			{@const anzahl = t.zeilen.reduce(
				(s, z) => s + (z.art === 'buendel' ? z.eintraege.length : 1),
				0
			)}
			<section class="tag" aria-labelledby="{uid}-{t.tag}">
				<header class="tag-kopf">
					<h3 id="{uid}-{t.tag}">{tagText(t.tag)}</h3>
					<span class="tag-anzahl">{anzahlText(anzahl)}</span>
				</header>
				<ol class="linie">
					{#each t.zeilen as z (z.art === 'buendel' ? buendelSchluessel(z) : z.eintrag.id)}
						{#if z.art === 'einzeln'}
							<li class="zeile" class:heikel={z.heikel}>
								<span class="punkt" aria-hidden="true"></span>
								<time class="uhr" datetime={iso(z.eintrag)}>{uhrzeit(z.eintrag)}</time>
								<p class="satz">
									<strong>{z.eintrag.werName}</strong>
									{restSatz(z.eintrag)}
									{#if z.heikel}<span class="marke heikel-marke">Heikel</span>{/if}
									{#if ausArchiv(z.eintrag)}<span class="marke archiv-marke">Archiv</span>{/if}
								</p>
							</li>
						{:else}
							{@const schluessel = buendelSchluessel(z)}
							{@const listeId = `${uid}-b-${schluessel.replace(/[^a-z0-9]/gi, '-')}`}
							{@const ist = offen[schluessel] ?? false}
							<li class="zeile buendel">
								<span class="punkt" aria-hidden="true"></span>
								<time class="uhr" datetime={iso(z.eintraege[0])}>{uhrzeit(z.eintraege[0])}</time>
								<div class="satz">
									<p>
										<strong>{z.werName}</strong>
										{buendelSatz(z.aktion, z.eintraege.length)}
									</p>
									<button
										type="button"
										class="aufklappen"
										aria-expanded={ist}
										aria-controls={ist ? listeId : undefined}
										onclick={() => (offen[schluessel] = !ist)}
									>
										{ist ? 'Einzeln ausblenden' : `Alle ${z.eintraege.length} einzeln zeigen`}
										<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"
											><path
												d={ist ? 'M3.5 10 8 5.5l4.5 4.5' : 'M3.5 6 8 10.5 12.5 6'}
												fill="none"
												stroke="currentColor"
												stroke-width="2"
												stroke-linecap="round"
												stroke-linejoin="round"
											/></svg
										>
									</button>
									{#if ist}
										<ul class="einzeln" id={listeId}>
											{#each z.eintraege as e (e.id)}
												<li>
													<time class="uhr" datetime={iso(e)}>{uhrzeit(e)}</time>
													<span>
														<strong>{e.werName}</strong>
														{restSatz(e)}
														{#if ausArchiv(e)}<span class="marke archiv-marke">Archiv</span>{/if}
													</span>
												</li>
											{/each}
										</ul>
									{/if}
								</div>
							</li>
						{/if}
					{/each}
				</ol>
			</section>
		{/each}
	</div>
	{#if zeilen.length > PRO_SEITE}
		<div class="blaettern">
			<Blaettern
				seite={seiteJetzt}
				proSeite={PRO_SEITE}
				gesamt={zeilen.length}
				was="Protokoll"
				onseite={(s) => (seite = s)}
			/>
		</div>
	{/if}
{/if}

<style>
	.blaettern {
		margin-top: var(--abstand-4);
	}
	.zeitleiste {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
	}
	.tag-kopf {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: var(--abstand-1) var(--abstand-3);
		padding-bottom: var(--abstand-2);
		margin-bottom: var(--abstand-1);
		border-bottom: 1px solid var(--farbe-linie);
	}
	h3 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.2;
	}
	.tag-anzahl {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	/* Senkrechte Linie mit Punkten: Jede Zeile verbindet ihren Punkt mit dem der nächsten. */
	.linie {
		list-style: none;
		margin: 0;
		padding: var(--abstand-1) 0 0 var(--abstand-5);
	}
	.zeile:not(:last-child)::before {
		content: '';
		position: absolute;
		left: -18px;
		top: 21px;
		bottom: -21px;
		width: 2px;
		background: var(--farbe-linie);
	}
	.zeile {
		position: relative;
		display: grid;
		grid-template-columns: 3.1rem minmax(0, 1fr);
		gap: var(--abstand-1) var(--abstand-2);
		padding: var(--abstand-2) 0;
	}
	.punkt {
		position: absolute;
		left: -23px;
		top: 15px;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--flaeche);
		border: 2.5px solid var(--akzent);
	}
	.buendel .punkt {
		background: var(--akzent-hell);
		border-color: var(--farbe-petrol-500);
	}
	.heikel .punkt {
		left: -25px;
		top: 13px;
		width: 16px;
		height: 16px;
		border: 3px solid var(--flaeche);
		background: var(--warnung);
		box-shadow: 0 0 0 2px var(--warnung);
	}
	.uhr {
		font-size: var(--text-klein);
		font-variant-numeric: tabular-nums;
		color: var(--text-leise);
		padding-top: 2px;
	}
	.satz,
	.satz p {
		margin: 0;
		line-height: 1.5;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.heikel .satz {
		padding: var(--abstand-2) var(--abstand-3);
		margin: -8px 0 -4px;
		border-radius: var(--radius-mittel);
		background: var(--warnung-flaeche);
	}
	.marke {
		display: inline-block;
		margin-left: var(--abstand-1);
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.02em;
		vertical-align: 1px;
		white-space: nowrap;
	}
	.heikel-marke {
		background: var(--warnung);
		color: var(--farbe-flaeche);
	}
	.archiv-marke {
		background: var(--zweit-flaeche);
		color: var(--zweit-text);
	}
	.aufklappen {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-1);
		min-height: 44px;
		margin: 0 0 -8px -10px;
		padding: 0 var(--abstand-2);
		border: none;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
	}
	.aufklappen:hover,
	.aufklappen[aria-expanded='true'] {
		background: var(--akzent-hell);
		color: var(--text);
	}
	.einzeln {
		list-style: none;
		margin: var(--abstand-3) 0 var(--abstand-1);
		padding: var(--abstand-1) 0 var(--abstand-1) var(--abstand-3);
		border-left: 2px dotted var(--farbe-linie);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		font-size: var(--text-lesen);
	}
	.einzeln li {
		display: grid;
		grid-template-columns: 3.1rem minmax(0, 1fr);
		gap: var(--abstand-2);
	}
</style>
