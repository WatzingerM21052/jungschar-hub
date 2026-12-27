<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import DruckStil from '#lib/components/DruckStil.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import KochModus from '#lib/components/rezepte/KochModus.svelte';
	import LagerEinkauf from '#lib/components/rezepte/LagerEinkauf.svelte';
	import RezeptBearbeiten from '#lib/components/rezepte/RezeptBearbeiten.svelte';
	import RezeptBild from '#lib/components/rezepte/RezeptBild.svelte';
	import DruckDialog from '#lib/components/druck/DruckDialog.svelte';
	import RezeptDruck from '#lib/components/druck/RezeptDruck.svelte';
	import { druckWahl } from '#lib/druckwahl.svelte.ts';
	import RezeptKarte from '#lib/components/rezepte/RezeptKarte.svelte';
	import SammlungWahl from '#lib/components/rezepte/SammlungWahl.svelte';
	import { allergene } from '#lib/allergene.ts';
	import { alleAktionen } from '#lib/demo/aktionenJetzt.svelte.ts';
	import { lagerPortionen } from '#lib/demo/lagerorgaAktionen.svelte.ts';
	import {
		aehnlicheRezepte,
		ergibtText,
		PERSONEN,
		quellenLink,
		rezeptMenge
	} from '#lib/demo/rezepte.ts';
	import {
		darfRezepteAendern,
		rezeptArchivieren,
		rezeptGeplantIn,
		rezeptKopieren,
		rezeptLoeschen,
		rezeptVerwendet,
		sammlungenVon
	} from '#lib/demo/rezepteAktionen.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { herunterladen } from '#lib/herunterladen.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { rezepteAlsDatei } from '#lib/rezepte/erkennen.ts';
	import type { IconName } from '#lib/icons.ts';
	import type { PageProps } from './$types';

	/*
	 * Rezeptseite (Block E2c, 19.12.2026): ein Rezept als eigene Unterseite
	 * statt im Dialog. Oben Bild und Eckdaten, darunter Zutaten (umrechenbar,
	 * zum Abhaken beim Einkaufen oder Kochen) und nummerierte Schritte, rechts
	 * bzw. darunter Allergene, wo es geplant ist, Sammlungen und Quelle. Am Ende
	 * „Passt auch dazu“. Fehlt die ID (gelöscht, falscher Link), steht ein
	 * Hinweis da, kein Fehler.
	 */
	let { data }: PageProps = $props();
	const rezept = $derived(demo.rezepte.find((r) => r.id === data.id) ?? null);
	const darf = $derived(darfRezepteAendern());
	const uid = $props.id();

	// ---------- Personen ----------
	const ersteLager = alleAktionen().find((a) => a.art === 'lager' && a.id in demo.lagerorga);
	const lagerZahl = ersteLager ? lagerPortionen(ersteLager.id) : 0;
	/** Gewählt wird in der Einheit der Vorlage (Personen, Stück, Laibe …), gerechnet je Person. */
	let anzahl = $state(10);
	const einheit = $derived(rezept?.ergibt?.einheit ?? PERSONEN);
	const personen = $derived(
		rezept?.ergibt ? (anzahl / rezept.ergibt.menge) * rezept.portionen : anzahl
	);
	const personenRund = (n: number) => {
		const p = Math.max(1, Math.round(n));
		return p === 1 ? '1 Person' : `${p} Personen`;
	};
	let abgehakt = $state<number[]>([]);
	let fuer = '';
	$effect(() => {
		// Neues Rezept (Wechsel über „Passt auch dazu“): frisch anfangen.
		// Ebenso, wenn die Vorlage auf Stück, Blech … umgestellt wurde.
		const stand = rezept && `${rezept.id}|${rezept.ergibt?.menge ?? ''}|${einheit}`;
		if (rezept && stand && stand !== fuer) {
			fuer = stand;
			anzahl = rezept.ergibt?.menge ?? (rezept.portionen > 1 ? rezept.portionen : 10);
			abgehakt = [];
		}
	});
	const fuerText = $derived(
		rezept?.ergibt ? ergibtText({ menge: anzahl, einheit }) : personenRund(anzahl)
	);
	const schnell = $derived(
		(rezept?.ergibt
			? [
					{ n: rezept.ergibt.menge, text: 'Vorlage' },
					{ n: rezept.ergibt.menge * 2, text: 'doppelt' }
				]
			: [
					...(rezept && rezept.portionen > 1 ? [{ n: rezept.portionen, text: 'Vorlage' }] : []),
					...(lagerZahl ? [{ n: lagerZahl, text: 'Lager' }] : []),
					{ n: 10, text: '' },
					{ n: 25, text: '' }
				]
		).filter((s, i, alle) => alle.findIndex((x) => x.n === s.n) === i)
	);

	// ---------- Abgeleitet ----------
	const geplant = $derived(rezept ? rezeptGeplantIn(rezept.id) : []);
	const verwendet = $derived(rezept ? rezeptVerwendet(rezept.id) : 0);
	const sammlungen = $derived(rezept ? sammlungenVon(rezept.id) : []);
	const aehnlich = $derived(rezept ? aehnlicheRezepte(demo.rezepte, rezept) : []);
	const link = $derived(quellenLink(rezept?.quelle));
	const allergenName = (id: string) => allergene.find((a) => a.id === id)?.name ?? id;
	const tagFormat = new Intl.DateTimeFormat('de-AT', {
		weekday: 'short',
		day: 'numeric',
		month: 'long'
	});
	const tag = (iso: string) => tagFormat.format(new Date(`${iso}T12:00`));
	const geaendert = $derived(
		rezept
			? new Intl.DateTimeFormat('de-AT', { day: 'numeric', month: 'long', year: 'numeric' }).format(
					new Date(`${rezept.geaendert}T12:00`)
				)
			: ''
	);

	// ---------- Dialoge ----------
	let bearbeitenOffen = $state(false);
	let sammlungOffen = $state(false);
	let einkaufOffen = $state(false);
	let kochOffen = $state(false);
	let loeschenOffen = $state(false);

	function archivUmschalten() {
		if (!rezept) return;
		const name = rezept.name;
		const jetzt = !rezept.archiviert;
		const u = rezeptArchivieren(rezept.id, jetzt);
		if (u)
			melden(jetzt ? `„${name}“ ist im Archiv.` : `„${name}“ ist wieder da.`, { rueckgaengig: u });
	}
	async function kopieren() {
		if (!rezept) return;
		const k = rezeptKopieren(rezept.id);
		if (!k) return;
		await goto(resolve('/leitung/rezepte/[id]', { id: k.id }));
		melden('Kopie angelegt.', { rueckgaengig: k.umkehr });
	}
	async function loeschenJa() {
		if (!rezept) return;
		const name = rezept.name;
		const u = rezeptLoeschen(rezept.id);
		if (!u) return;
		await goto(resolve('/leitung/rezepte'));
		melden(`„${name}“ gelöscht.`, { rueckgaengig: u });
	}
	function alsDatei() {
		if (!rezept) return;
		herunterladen(
			new Blob([rezepteAlsDatei([rezept])], { type: 'application/json' }),
			`rezept-${rezept.id}.json`
		);
	}

	let druckenOffen = $state(false);

	const mehr = $derived.by(() => {
		if (!rezept) return [];
		const liste: { text: string; aktion: () => void; gefahr?: boolean; icon?: IconName }[] = [];
		if (darf)
			liste.push({
				text: 'Auf Lager-Einkauf',
				icon: 'clipboard-list',
				aktion: () => (einkaufOffen = true)
			});
		if (darf) liste.push({ text: 'Kopie anlegen', icon: 'share', aktion: kopieren });
		liste.push({ text: 'Als Datei speichern', icon: 'download', aktion: alsDatei });
		if (darf)
			liste.push({
				text: rezept.archiviert ? 'Aus dem Archiv holen' : 'Ins Archiv',
				icon: 'history',
				aktion: archivUmschalten
			});
		if (darf && rezept.archiviert && verwendet === 0)
			liste.push({
				text: 'Endgültig löschen',
				icon: 'trash',
				gefahr: true,
				aktion: () => (loeschenOffen = true)
			});
		return liste;
	});
</script>

<svelte:head><title>{rezept?.name ?? 'Rezept'} · Rezepte · Jungschar-Hub</title></svelte:head>

<RueckLink href={resolve('/leitung/rezepte')} text="Rezepte" bezeichnung="Zurück zu: Rezepte" />

{#if !rezept}
	<Leer
		bild="wegweiser"
		titel="Dieses Rezept gibt es nicht (mehr)"
		text="Vielleicht wurde es gelöscht. Alle anderen findest du in der Rezeptsammlung."
	>
		{#snippet aktion()}
			<a class="knopf-klein" href={resolve('/leitung/rezepte')}>Zu den Rezepten</a>
		{/snippet}
	</Leer>
{:else}
	{@const r = rezept}
	<article class="rezept">
		<header class="kopf">
			<div class="bild"><RezeptBild rezept={r} form="kopf" /></div>
			<div class="kopf-text">
				<div class="titelblock">
					<p class="marken">
						{#each r.mahlzeiten as m (m)}<a
								class="chip"
								href="{resolve('/leitung/rezepte')}?mahlzeit={encodeURIComponent(m)}">{m}</a
							>{/each}
						{#if r.vegan}<a class="chip gut" href="{resolve('/leitung/rezepte')}?ernaehrung=vegan"
								>vegan</a
							>{:else if r.vegetarisch}<a
								class="chip gut"
								href="{resolve('/leitung/rezepte')}?ernaehrung=vegetarisch">vegetarisch</a
							>{/if}
						{#if r.archiviert}<span class="chip warn">im Archiv</span>{/if}
					</p>
					<h1>{r.name}</h1>
					{#if r.beschreibung}<p class="beschreibung">{r.beschreibung}</p>{/if}
					<p class="byline">Zuletzt geändert am {geaendert}</p>
				</div>

				<dl class="eckdaten">
					<div>
						<Icon name="clock" groesse={20} />
						<dt>Zeit</dt>
						<dd>{r.dauer ? `${r.dauer} Min.` : 'offen'}</dd>
					</div>
					{#if r.ergibt}
						<div>
							<Icon name="utensils" groesse={20} />
							<dt>Ergibt</dt>
							<dd>{ergibtText(r.ergibt)}</dd>
						</div>
					{:else if r.portionen > 1}
						<div>
							<Icon name="users" groesse={20} />
							<dt>Vorlage</dt>
							<dd>{r.portionen} Pers.</dd>
						</div>
					{:else}
						<div>
							<Icon name="utensils" groesse={20} />
							<dt>Zutaten</dt>
							<dd>{r.zutaten.length}</dd>
						</div>
					{/if}
					<div>
						<Icon name="flame" groesse={20} />
						<dt>Aufwand</dt>
						<dd>{r.schwierigkeit ?? 'offen'}</dd>
					</div>
					<div>
						<Icon name="calendar" groesse={20} />
						<dt>Geplant</dt>
						<dd>{verwendet ? `${verwendet}-mal` : 'noch nie'}</dd>
					</div>
				</dl>

				<div class="aktionen">
					<button type="button" class="knopf haupt" onclick={() => (kochOffen = true)}
						><Icon name="chef-hat" groesse={18} /> Kochmodus starten</button
					>
					<div class="neben">
						{#if darf}
							<button type="button" class="knopf" onclick={() => (bearbeitenOffen = true)}
								><Icon name="pencil" groesse={18} /> Bearbeiten</button
							>
							<button type="button" class="knopf" onclick={() => (sammlungOffen = true)}
								><Icon name="bookmark" groesse={18} /> Sammlung</button
							>
						{/if}
						<button type="button" class="knopf" onclick={() => (druckenOffen = true)}
							><Icon name="printer" groesse={18} /> Drucken</button
						>
						{#if mehr.length}<MehrMenue bezeichnung={r.name} eintraege={mehr} />{/if}
					</div>
				</div>
			</div>
		</header>

		<div class="inhalt">
			<div class="zutaten-spalte">
				<section class="karte zutaten-karte" aria-labelledby="{uid}-zutaten">
					<div class="karten-kopf">
						<h2 id="{uid}-zutaten">Zutaten</h2>
						<span class="personen">
							<label for="{uid}-personen">für</label>
							<Stepper
								id="{uid}-personen"
								bezeichnung={einheit}
								min={r.ergibt && r.ergibt.menge < 1 ? 0.5 : 1}
								max={r.ergibt ? 5000 : 500}
								bind:wert={() => anzahl, (v) => (anzahl = v ?? 1)}
							/>
							{einheit}
						</span>
					</div>
					<div class="schnell" role="group" aria-label="Schnell wählen">
						{#each schnell as s (s.n)}
							<button
								type="button"
								class="schnellwahl"
								aria-pressed={anzahl === s.n}
								onclick={() => (anzahl = s.n)}
								>{s.n}{#if s.text}&nbsp;· {s.text}{/if}</button
							>
						{/each}
					</div>
					{#if r.ergibt}
						<p class="leise klein">Reicht für etwa {personenRund(personen)}.</p>
					{/if}
					{#if r.zutaten.length}
						<ul class="zutaten">
							{#each r.zutaten as z, i (i)}
								{@const an = abgehakt.includes(i)}
								<li class={{ an }}>
									<label>
										<input
											type="checkbox"
											checked={an}
											onchange={(e) =>
												(abgehakt = e.currentTarget.checked
													? [...abgehakt, i]
													: abgehakt.filter((x) => x !== i))}
										/>
										<b>{z.menge ? rezeptMenge(z.menge * personen, z.einheit) : 'nach Bedarf'}</b>
										<span>{z.name}</span>
									</label>
								</li>
							{/each}
						</ul>
						{#if abgehakt.length}
							<p class="leise klein abgehakt">
								{abgehakt.length} von {r.zutaten.length} abgehakt
								<button type="button" class="textknopf" onclick={() => (abgehakt = [])}
									>Haken entfernen</button
								>
							</p>
						{/if}
					{:else}
						<p class="leise">Noch keine Zutaten.</p>
					{/if}
				</section>
			</div>
			<div class="haupt-spalte">
				<section class="ablauf" aria-labelledby="{uid}-schritte">
					<div class="karten-kopf">
						<h2 id="{uid}-schritte">Zubereitung</h2>
						{#if r.zubereitung.length}<span class="leise klein"
								>{r.zubereitung.length} {r.zubereitung.length === 1 ? 'Schritt' : 'Schritte'}</span
							>{/if}
					</div>
					{#if r.zubereitung.length}
						<ol class="schritte">
							{#each r.zubereitung as s, i (i)}
								<li>
									<span class="nr" aria-hidden="true">{i + 1}</span>
									<p>{s}</p>
								</li>
							{/each}
						</ol>
					{:else}
						<p class="leise">Noch keine Schritte eingetragen.</p>
					{/if}
					{#if r.tipp}
						<aside class="tipp">
							<Icon name="sparkles" groesse={20} />
							<div>
								<strong>Tipp für die Lagerküche</strong>
								<p>{r.tipp}</p>
							</div>
						</aside>
					{/if}
				</section>
				<section class="details" aria-labelledby="{uid}-wissen">
					<h2 id="{uid}-wissen">Gut zu wissen</h2>
					<section class="zeile" aria-labelledby="{uid}-allergene">
						<h3 id="{uid}-allergene">Allergene</h3>
						<div class="wert">
							{#if r.allergene.length}
								<ul class="kacheln">
									{#each r.allergene as a (a)}
										<li><span class="buchstabe">{a}</span> {allergenName(a)}</li>
									{/each}
								</ul>
							{:else}
								<p class="leise">Keine der 14 Hauptallergene eingetragen.</p>
							{/if}
						</div>
					</section>

					<section class="zeile" aria-labelledby="{uid}-geplant">
						<h3 id="{uid}-geplant">Geplant in</h3>
						<div class="wert">
							{#if geplant.length}
								<ul class="geplant">
									{#each geplant as g, i (i)}
										<li>
											<a href={resolve('/aktionen/[id]/organisation', { id: g.aktionId })}>
												<span class="g-titel">{g.aktion}</span>
												<span class="leise klein"
													>{tag(g.datum)} · {g.mahlzeit}{g.alternative
														? ' · als Alternative'
														: ''}</span
												>
											</a>
										</li>
									{/each}
								</ul>
							{:else}
								<p class="leise">
									Noch in keinem Lager geplant. Im Essensplan eines Lagers auswählen.
								</p>
							{/if}
						</div>
					</section>

					<section class="zeile" aria-labelledby="{uid}-sammlungen">
						<h3 id="{uid}-sammlungen">Sammlungen</h3>
						<div class="wert">
							{#if sammlungen.length}
								<p class="marken">
									{#each sammlungen as s (s.id)}<a
											class="chip"
											href={resolve('/leitung/rezepte/sammlungen/[id]', { id: s.id })}>{s.name}</a
										>{/each}
								</p>
							{:else}
								<p class="leise">In keiner Sammlung.</p>
							{/if}
						</div>
					</section>

					{#if r.quelle}
						<section class="zeile" aria-labelledby="{uid}-quelle">
							<h3 id="{uid}-quelle">Quelle</h3>
							<div class="wert">
								<p class="quelle">
									{#if link}<a href={link} target="_blank" rel="noopener noreferrer external"
											>{r.quelle}</a
										>{:else}{r.quelle}{/if}
								</p>
							</div>
						</section>
					{/if}
				</section>
			</div>
		</div>

		{#if aehnlich.length}
			<section class="aehnlich" aria-labelledby="{uid}-aehnlich">
				<h2 id="{uid}-aehnlich">Passt auch dazu</h2>
				<ul class="raster">
					{#each aehnlich as a (a.id)}<li><RezeptKarte rezept={a} /></li>{/each}
				</ul>
			</section>
		{/if}
	</article>

	<KochModus rezept={r} {personen} fuer={fuerText} bind:offen={kochOffen} />
	{#if darf}
		<RezeptBearbeiten bind:offen={bearbeitenOffen} rezept={r} />
		<SammlungWahl bind:offen={sammlungOffen} rezept={r} />
		<LagerEinkauf
			bind:offen={einkaufOffen}
			rezept={r}
			personenStart={lagerZahl || Math.max(1, Math.round(personen))}
		/>
		<Bestaetigung
			bind:offen={loeschenOffen}
			titel="Rezept endgültig löschen?"
			gefaehrlich
			bestaetigenText="Löschen"
			onbestaetigen={loeschenJa}
		>
			<p>„{r.name}“ ist in keinem Lager geplant und verschwindet aus dem Archiv.</p>
		</Bestaetigung>
	{/if}

	<DruckStil />
	<DruckDialog bind:offen={druckenOffen} />
	<RezeptDruck rezept={r} {personen} fuer={fuerText} bunt={druckWahl.farbe === 'bunt'} />
{/if}

<style>
	/* Ruhige, edle Rezeptseite (E2c): großes Bild, überlappende Karte mit
	   Anzeigeschrift, Zutaten als mitlaufende Spalte, Schritte daneben. */
	.rezept {
		display: grid;
		gap: var(--abstand-5);
		animation: auftauchen 0.35s ease both;
	}
	@keyframes auftauchen {
		from {
			opacity: 0;
		}
	}
	/* Kopf als eine Karte über die volle Breite: Bild links, Text rechts,
	   gleiche Kanten wie der Inhalt darunter. */
	.kopf {
		display: grid;
		grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
		box-shadow: 0 18px 44px -26px rgba(11, 40, 42, 0.35);
	}
	/* Nur das Bild wird beschnitten: Mit `overflow` am ganzen Kopf blieb das
	   ⋯-Menü darin gefangen und verschob beim Öffnen den Inhalt. */
	.bild {
		min-height: 100%;
		overflow: hidden;
		border-radius: calc(var(--radius-gross) - 1px) 0 0 calc(var(--radius-gross) - 1px);
	}
	.bild :global(img) {
		height: 100%;
		min-height: 320px;
		max-height: none;
		aspect-ratio: auto;
		border-radius: 0;
	}
	.kopf-text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-4);
		padding: var(--abstand-5);
		min-width: 0;
	}
	.titelblock {
		display: grid;
		gap: var(--abstand-2);
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-size: clamp(30px, 3.4vw, 44px);
		font-weight: 400;
		line-height: 1.05;
		letter-spacing: -0.01em;
		overflow-wrap: anywhere;
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-size: 24px;
		font-weight: 400;
		line-height: 1.15;
	}
	.beschreibung {
		margin: 0;
		max-width: 60ch;
		color: var(--text-leise);
		font-size: var(--text-h3);
		line-height: 1.5;
	}
	.byline {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.klein {
		font-size: var(--text-klein);
	}
	.marken {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 0;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		min-height: 26px;
		padding: 0 10px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--text);
		font-size: var(--text-klein);
		font-weight: 700;
		text-decoration: none;
		transition:
			background-color 0.18s ease,
			border-color 0.18s ease;
	}
	a.chip:hover {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.chip.gut {
		border-color: color-mix(in srgb, var(--erfolg) 40%, transparent);
		background: color-mix(in srgb, var(--erfolg) 12%, transparent);
	}
	.chip.warn {
		border-color: transparent;
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
	}
	.eckdaten {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--abstand-2);
		margin: 0;
	}
	.eckdaten > div {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-rows: auto auto;
		column-gap: 8px;
		align-items: center;
		padding: 10px 12px;
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--akzent) 7%, var(--flaeche));
	}
	.eckdaten :global(svg) {
		grid-row: span 2;
		color: var(--akzent);
	}
	dt {
		color: var(--text-leise);
		font-size: var(--text-etikett);
		line-height: 1.2;
	}
	dd {
		margin: 0;
		font-size: 15.5px;
		font-weight: 700;
		line-height: 1.25;
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
	}
	/* Hauptknopf über die ganze Breite, darunter gleich breite Nebenknöpfe. */
	.aktionen {
		display: grid;
		gap: var(--abstand-2);
		margin-top: auto;
	}
	.knopf.haupt {
		justify-content: center;
		min-height: 48px;
		font-size: 15.5px;
	}
	.neben {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.neben .knopf {
		flex: 1 1 0;
		justify-content: center;
		min-width: 0;
		padding: 0 10px;
	}
	.knopf,
	.knopf-klein {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 42px;
		padding: 0 16px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-lesen);
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color 0.18s ease,
			border-color 0.18s ease,
			box-shadow 0.18s ease;
	}
	.knopf:hover,
	.knopf-klein:hover {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.knopf.haupt {
		border-color: transparent;
		background: var(--akzent);
		color: var(--akzent-text);
		box-shadow: 0 6px 16px -8px var(--akzent);
	}
	.knopf.haupt:hover {
		background: var(--akzent-dunkel);
	}
	/* ---------- Inhalt ---------- */
	.inhalt {
		display: grid;
		grid-template-columns: minmax(280px, 340px) minmax(0, 1fr);
		gap: var(--abstand-5);
		align-items: start;
	}
	/* Läuft mit, bleibt unter der Kopfleiste (56 px) und wird bei langen
	   Listen in sich scrollbar, damit das Ende immer erreichbar ist. */
	.zutaten-spalte {
		position: sticky;
		top: calc(56px + var(--abstand-3));
		max-height: calc(100dvh - 56px - 2 * var(--abstand-3));
		overflow: auto;
		overscroll-behavior: contain;
		border-radius: var(--radius-gross);
	}
	.haupt-spalte {
		display: grid;
		gap: var(--abstand-4);
		min-width: 0;
	}
	.karte {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	.karten-kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2);
	}
	.personen {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.schnell {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.schnellwahl {
		min-height: 32px;
		padding: 0 12px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		font-size: var(--text-klein);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.18s ease,
			border-color 0.18s ease,
			color 0.18s ease;
	}
	.schnellwahl:hover {
		border-color: var(--akzent);
	}
	.schnellwahl[aria-pressed='true'] {
		border-color: var(--akzent);
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.zutaten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
	}
	.zutaten label {
		display: grid;
		grid-template-columns: 22px 6.5em minmax(0, 1fr);
		align-items: center;
		gap: 10px;
		min-height: 44px;
		padding: 4px 6px;
		margin: 0 -6px;
		border-radius: var(--radius-klein);
		cursor: pointer;
		overflow-wrap: anywhere;
		transition: background-color 0.15s ease;
	}
	.zutaten label:hover {
		background: color-mix(in srgb, var(--text) 4%, transparent);
	}
	.zutaten li + li label {
		border-top: 1px solid color-mix(in srgb, var(--farbe-linie) 70%, transparent);
		border-radius: 0;
	}
	.zutaten input {
		width: 20px;
		height: 20px;
		accent-color: var(--akzent);
	}
	.zutaten b {
		font-variant-numeric: tabular-nums;
	}
	.zutaten b,
	.zutaten span {
		text-decoration: line-through transparent;
		transition:
			color 0.2s ease,
			text-decoration-color 0.2s ease;
	}
	.zutaten li.an b,
	.zutaten li.an span {
		color: var(--text-leise);
		text-decoration-color: currentColor;
	}
	.abgehakt {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.textknopf {
		min-height: 36px;
		padding: 0 8px;
		border: 0;
		border-radius: var(--radius-pille);
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.textknopf:hover {
		background: var(--akzent-hell);
	}
	/* ---------- Zubereitung ---------- */
	.ablauf {
		display: grid;
		gap: var(--abstand-4);
		padding: var(--abstand-4) var(--abstand-5);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	.schritte {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-4);
	}
	.schritte li {
		display: grid;
		grid-template-columns: 40px minmax(0, 1fr);
		gap: var(--abstand-3);
		align-items: start;
	}
	.nr {
		font-family: var(--schrift-anzeige);
		font-size: 30px;
		font-weight: 400;
		line-height: 1;
		color: var(--akzent);
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	.schritte p {
		margin: 2px 0 0;
		font-size: 16.5px;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	.tipp {
		display: flex;
		gap: var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-4);
		border-left: 3px solid var(--akzent);
		border-radius: 0 var(--radius-mittel) var(--radius-mittel) 0;
		background: var(--akzent-hell);
		color: var(--text);
	}
	.tipp :global(svg) {
		flex: none;
		color: var(--akzent);
	}
	.tipp p {
		margin: 2px 0 0;
	}
	/* ---------- Gut zu wissen: eine Karte, Zeilen mit Label links ---------- */
	.details {
		display: grid;
		padding: var(--abstand-4) var(--abstand-5);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	.details > h2 {
		margin-bottom: var(--abstand-2);
	}
	.zeile {
		display: grid;
		grid-template-columns: 140px minmax(0, 1fr);
		gap: var(--abstand-3);
		align-items: start;
		padding: var(--abstand-3) 0;
	}
	.zeile + .zeile {
		border-top: 1px solid var(--farbe-linie);
	}
	.zeile h3 {
		margin: 0;
		padding-top: 4px;
		color: var(--text-leise);
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.wert {
		min-width: 0;
	}
	.kacheln {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.kacheln li {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 3px 10px 3px 4px;
		border-radius: var(--radius-pille);
		background: var(--warnung-flaeche);
		color: var(--warnung-dunkel);
		font-size: var(--text-mittel);
		font-weight: 700;
	}
	.buchstabe {
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: var(--flaeche);
		font-size: var(--text-etikett);
	}
	.geplant {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 4px;
	}
	.geplant a {
		display: flex;
		flex-direction: column;
		padding: 8px 10px;
		border-radius: var(--radius-klein);
		color: var(--text);
		text-decoration: none;
		background: color-mix(in srgb, var(--text) 4%, var(--flaeche));
		transition: background-color 0.18s ease;
	}
	.geplant a:hover {
		background: var(--akzent-hell);
	}
	.g-titel {
		font-weight: 700;
	}
	.quelle {
		margin: 0;
		overflow-wrap: anywhere;
	}
	.quelle a {
		color: var(--akzent);
	}
	/* ---------- Passt auch dazu ---------- */
	.aehnlich {
		display: grid;
		gap: var(--abstand-3);
	}
	.aehnlich h2 {
		font-size: 28px;
	}
	.raster {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
		gap: var(--abstand-3);
	}
	@media (min-width: 900px) and (max-width: 1279px) {
		.eckdaten {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 899px) {
		.inhalt {
			grid-template-columns: minmax(0, 1fr);
		}
		.zutaten-spalte {
			position: static;
		}
		.kopf {
			grid-template-columns: minmax(0, 1fr);
		}
		.bild {
			border-radius: calc(var(--radius-gross) - 1px) calc(var(--radius-gross) - 1px) 0 0;
		}
		.bild :global(img) {
			min-height: 0;
			aspect-ratio: 16 / 8;
		}
	}
	@media (max-width: 599px) {
		.kopf-text {
			padding: var(--abstand-4) var(--abstand-3);
		}
		.eckdaten {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.neben {
			gap: 6px;
		}
		/* Schmal: Symbol über der Beschriftung, damit alle drei Platz haben. */
		.neben .knopf {
			flex-direction: column;
			gap: 2px;
			min-height: 56px;
			padding: 6px 4px;
			border-radius: var(--radius-mittel);
			font-size: var(--text-klein);
		}
		.details {
			padding: var(--abstand-4) var(--abstand-3);
		}
		.zeile {
			grid-template-columns: minmax(0, 1fr);
			gap: 6px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.rezept {
			animation: none;
		}
	}
</style>
