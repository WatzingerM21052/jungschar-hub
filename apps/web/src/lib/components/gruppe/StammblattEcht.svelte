<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Abschnitt from '#lib/components/stammblatt/Abschnitt.svelte';
	import ErlaubnisAbholDialog from '#lib/components/stammblatt/ErlaubnisAbholDialog.svelte';
	import ErlaubnisRaster from '#lib/components/stammblatt/ErlaubnisRaster.svelte';
	import HinweisBearbeiten from '#lib/components/stammblatt/HinweisBearbeiten.svelte';
	import KinderListeAnsicht from '#lib/components/stammblatt/KinderListeAnsicht.svelte';
	import { gruppenBestand } from '#lib/echt/gruppenBestand.svelte.ts';
	import { serverQuelle } from '#lib/echt/gruppenQuelle.svelte.ts';
	import { rechtFehlt } from '#lib/echt/offen.svelte.ts';
	import { mehrzahl } from '#lib/format.ts';
	import type { GruppenQuelle } from '#lib/gruppe/quelle.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		absageText,
		fotoAnmerkung,
		fotoStandVon,
		karteOeffnen,
		name,
		type Karte
	} from '#lib/testraum/kinder.ts';
	import {
		abholungHolen,
		blattHolen,
		hinweisSpeichern,
		type Blatt
	} from '#lib/testraum/stammblatt.ts';
	import type { Kontaktperson } from '#lib/verwaltung/modell.ts';
	import { datumText, erlaubnisStand, kindUntertitel } from '#lib/verwaltung/stammblatt.ts';
	import { wortschatz } from '#lib/wortschatz.ts';
	import AbzeichenAmKind from './AbzeichenAmKind.svelte';
	import GruppenLaden from './GruppenLaden.svelte';
	import KindDialoge from './KindDialoge.svelte';
	import NotfallkarteAnsicht from './NotfallkarteAnsicht.svelte';

	/*
	 * Stammblatt im echten Konto (Entscheidung 0040): derselbe Aufbau wie in der
	 * Testversion, alles vom Server. Notfallkarte und Abholung kommen erst beim
	 * Aufklappen, auch am PC, weil jeder Blick im Protokoll steht.
	 */
	let { kindId }: { kindId: string } = $props();

	const heute = tagSchluessel(new Date());
	const amPc = new MediaQuery('min-width: 1000px', false);
	const b = gruppenBestand();
	onMount(() => void b.laden());

	const kind = $derived(b.daten?.kinder.find((k) => k.id === kindId && k.leitung));
	const gruppen = $derived(b.gruppen.filter((g) => kind?.gruppen.includes(g.id)));
	const gruppe = $derived(
		gruppen.find((g) => g.id === page.url.searchParams.get('gruppe')) ?? gruppen[0]
	);
	const nachbarn = $derived(
		gruppe
			? (b.daten?.kinder ?? [])
					.filter((k) => k.leitung && k.status === 'aktiv' && k.gruppen.includes(gruppe.id))
					.map((k) => ({
						id: k.id,
						name: name(k),
						href: `${resolve('/leitung/gruppe/[kind]', { kind: k.id })}?gruppe=${gruppe.id}`
					}))
			: []
	);

	/** Was geladen ist, gehört immer zu genau einem Kind. */
	let blatt = $state.raw<Blatt>();
	let blattVon = $state('');
	let fehler = $state('');
	let abholung = $state.raw<Kontaktperson[]>();
	let karte = $state.raw<Karte | null>();
	let quelle = $state.raw<GruppenQuelle>();
	async function blattLaden() {
		const id = kindId;
		if (blattVon !== id) blatt = abholung = karte = undefined;
		fehler = '';
		const e = await blattHolen(id);
		if (id !== kindId) return;
		if (e.art !== 'ok') {
			fehler = absageText(e)!;
			return;
		}
		// Hat sich etwas geändert, kommen die Namen beim nächsten Aufklappen neu.
		if (blatt?.stand !== e.daten.stand) abholung = undefined;
		blatt = e.daten;
		blattVon = id;
	}
	async function quelleLaden() {
		const g = gruppe;
		if (!g || !b.daten || quelle?.id === g.id) return;
		const neu = await serverQuelle(g, b.daten.kinder, b.verwaltet);
		if (g.id === gruppe?.id && !('fehler' in neu)) quelle = neu;
	}
	const da = $derived(!!kind);
	$effect(() => {
		void kindId;
		if (da) untrack(() => void blattLaden());
	});
	$effect(() => {
		void gruppe?.id;
		untrack(() => void quelleLaden());
	});

	async function abholungZeigen() {
		const id = kindId;
		if (abholung || !blatt?.abholer) return;
		const e = await abholungHolen(id);
		if (id !== kindId) return;
		if (e.art === 'ok') abholung = e.daten.abholung;
		else melden(absageText(e)!);
	}
	async function karteZeigen() {
		const id = kindId;
		if (karte || !kind?.karte) return;
		const e = await karteOeffnen(id);
		if (id !== kindId) return;
		if (e.art === 'ok') karte = e.daten.karte;
		else melden(absageText(e)!);
	}
	async function zettel() {
		if (!kind || !blatt) return;
		if (blatt.abholer && !abholung) await abholungZeigen();
		// Ohne die bisherigen Namen ginge beim Speichern etwas verloren.
		if (blatt && (!blatt.abholer || abholung)) dialog?.oeffnen(kind, blatt, abholung ?? []);
	}
	async function hinweisSenden(text: string) {
		if (!blatt) return;
		const e = await hinweisSpeichern({ id: kindId, stand: blatt.hinweisStand, hinweis: text });
		if (e.art === 'ok') melden(text ? 'Hinweis gespeichert.' : 'Hinweis entfernt.');
		await blattLaden();
		return absageText(e);
	}

	let dialog = $state<ErlaubnisAbholDialog>();
	let dialoge = $state<KindDialoge>();
	const stand = $derived(blatt && erlaubnisStand(blatt.erlaubnisse));
	const stunden = $derived(Object.values(quelle?.anwesenheit ?? {}));
	const dabei = $derived(stunden.filter((s) => s.includes(kindId)).length);
	const abzeichen = $derived(quelle?.abzeichen[kindId]?.length ?? 0);
	const FOTOS = { ja: 'Erlaubt', nein: 'Keine Fotos', offen: 'Noch offen' } as const;
	const darfVerwalten = $derived(
		(['aufnehmen', 'stammblatt', 'wechsel', 'herausnehmen'] as const).some((r) => !rechtFehlt(r))
	);
	const nummer = (t: string) => t.replace(/[^\d+]/g, '');
</script>

<svelte:head><title>{kind ? kind.vorname : 'Kind'} · Gruppe · Jungschar-Hub</title></svelte:head>

<RueckLink
	href="{resolve('/leitung/gruppe')}{gruppe ? `?gruppe=${gruppe.id}` : ''}#kinder"
	text={gruppe ? `Gruppe ${gruppe.name}` : 'Gruppen'}
/>

<GruppenLaden bestand={b}>
	{#snippet children(daten)}
		{#if !kind}
			<Leer titel="Nicht gefunden." text="Dieses Kind ist nicht mehr in deinen Gruppen." />
		{:else}
			<div class={['ansicht', { pc: amPc.current && gruppe }]}>
				{#if amPc.current && gruppe}
					<div class="liste">
						<KinderListeAnsicht gruppe={gruppe.name} aktivId={kind.id} kinder={nachbarn} />
					</div>
				{/if}
				<div class="blatt">
					<SeitenKopf
						titel={name(kind)}
						untertitel={kindUntertitel(
							kind.geburtsdatum ?? undefined,
							heute,
							gruppen.map((g) => g.name)
						)}
					>
						{#snippet aktionen()}
							{#if kind.status === 'aktiv' && darfVerwalten}
								<Knopf onclick={() => dialoge?.verwalten(kind)}>Verwalten</Knopf>
							{/if}
						{/snippet}
					</SeitenKopf>
					{#key kind.id}
						<div class="abschnitte">
							<Abschnitt
								id="stammdaten"
								icon="id-card"
								titel="Stammdaten"
								zusammenfassung="Geburtstag, Fotos"
								fest={amPc.current}
								offen
							>
								<dl>
									{#if kind.rufname}<div>
											<dt>Rufname</dt>
											<dd>{kind.rufname}</dd>
										</div>{/if}
									<div>
										<dt>Geboren</dt>
										<dd>{kind.geburtsdatum ? datumText(kind.geburtsdatum) : '—'}</dd>
									</div>
									<div>
										<dt>T-Shirt</dt>
										<dd>{kind.tshirt || '—'}</dd>
									</div>
									<div>
										<dt>Fotos</dt>
										<dd>
											{FOTOS[fotoStandVon(kind.fotos)]}{fotoAnmerkung(kind.fotos)
												? ` · „${fotoAnmerkung(kind.fotos)}“`
												: ''}
										</dd>
									</div>
									{#if stunden.length}<div>
											<dt>Gruppenstunden</dt>
											<dd>{dabei} von {stunden.length}</dd>
										</div>{/if}
								</dl>
							</Abschnitt>

							<Abschnitt
								id="notfall"
								icon="heart-pulse"
								titel={wortschatz.notfallkarte.name}
								ton="notfall"
								zusammenfassung={kind.karte ? 'ausgefüllt' : 'fehlt'}
								onzeigen={() => void karteZeigen()}
							>
								{#if !kind.karte}
									<p class="leise">Die füllt die Familie unter „Daten und Notfallkarte“ aus.</p>
								{:else if karte}
									<NotfallkarteAnsicht {karte} />
								{:else}
									<p class="leise" role="status">Wird geladen …</p>
								{/if}
							</Abschnitt>

							{#if fehler}
								<div class="fehler">
									<p role="alert">{fehler}</p>
									<Knopf onclick={() => void blattLaden()}>Noch einmal versuchen</Knopf>
								</div>
							{:else if blatt && stand}
								<Abschnitt
									id="erlaubnisse"
									icon="shield-check"
									titel={wortschatz.erlaubnisse.name}
									zusammenfassung="{stand.ja} ja · {stand.nein} nein{stand.offen
										? ` · ${stand.offen} offen`
										: ''}"
									fest={amPc.current}
								>
									{#snippet info()}<Erklaerung begriff="erlaubnisse" />{/snippet}
									<ErlaubnisRaster
										kind={{
											vorname: kind.vorname,
											erlaubnisse: blatt.erlaubnisse,
											vorschlaege: []
										}}
									/>
									<!-- Am eigenen Kind trägt man als Elternteil ein. -->
									{#if blatt.darf.erlaubnisse && !kind.familie}
										<div class="aktion">
											<Knopf onclick={() => void zettel()}>Vom Zettel eintragen</Knopf>
										</div>
									{/if}
								</Abschnitt>

								<Abschnitt
									id="abholung"
									icon="user-round-check"
									titel="Abholung"
									zusammenfassung={blatt.abholer
										? mehrzahl(blatt.abholer, 'Person', 'Personen')
										: 'niemand eingetragen'}
									onzeigen={() => void abholungZeigen()}
								>
									{#if !blatt.abholer}
										<p class="leise">Außer den Eltern ist niemand eingetragen.</p>
									{:else if abholung}
										<dl>
											{#each abholung as p, i (i)}
												<div>
													<dt class="person">
														{p.name}{p.beziehung ? ` (${p.beziehung})` : ''}
													</dt>
													<dd><a href="tel:{nummer(p.telefon)}">{p.telefon}</a></dd>
												</div>
											{/each}
										</dl>
									{:else}
										<p class="leise" role="status">Wird geladen …</p>
									{/if}
								</Abschnitt>

								<Abschnitt
									id="hinweis"
									icon="message-square"
									titel={wortschatz.hinweisLeitung.name}
									zusammenfassung={blatt.hinweis ? 'ein Hinweis' : '—'}
									fest={amPc.current}
								>
									{#snippet info()}<Erklaerung begriff="hinweisLeitung" />{/snippet}
									<p class={blatt.hinweis ? 'hinweis' : 'leise'}>
										{blatt.hinweis || 'Kein Hinweis.'}
									</p>
									{#if blatt.darf.hinweis}
										<div class="aktion">
											<HinweisBearbeiten
												kind={{
													id: kind.id,
													vorname: kind.vorname,
													hinweisLeitung: blatt.hinweis
												}}
												stichtag={heute}
												absenden={hinweisSenden}
											/>
										</div>
									{/if}
								</Abschnitt>
							{/if}

							{#if quelle}
								<Abschnitt
									id="pass"
									icon="star"
									titel={wortschatz.abenteuerPass.name}
									ton="pass"
									zusammenfassung="{abzeichen} Abzeichen"
									fest={amPc.current}
								>
									{#if abzeichen}
										<div class="aktion"><AbzeichenAmKind {quelle} {kind} /></div>
									{:else}
										<p class="leise">Noch keine Abzeichen.</p>
									{/if}
								</Abschnitt>
							{/if}
						</div>
					{/key}
				</div>
			</div>
		{/if}
		<KindDialoge bind:this={dialoge} {daten} verwaltet={b.verwaltet} laden={b.laden} />
	{/snippet}
</GruppenLaden>

<ErlaubnisAbholDialog
	bind:this={dialog}
	vomZettel
	onfertig={async () => {
		melden('Gespeichert.');
		await blattLaden();
	}}
/>

<style>
	.ansicht.pc {
		display: grid;
		grid-template-columns: 220px minmax(0, 720px);
		gap: var(--abstand-6);
		align-items: start;
	}
	.liste {
		position: sticky;
		top: 32px;
		max-height: calc(100vh - 64px);
		overflow-y: auto;
	}
	.blatt {
		min-width: 0;
		max-width: 720px;
	}
	.abschnitte {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--abstand-2);
		margin-top: var(--abstand-3);
	}
	dl {
		margin: 0;
	}
	dl > div {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--abstand-1) var(--abstand-4);
		padding: var(--abstand-2) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	dl > div:first-child {
		border-top: none;
	}
	dt {
		color: var(--text-leise);
	}
	dt.person {
		color: var(--text);
	}
	dd {
		margin: 0;
		min-width: 0;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	dd a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.aktion {
		display: flex;
		margin-top: var(--abstand-3);
	}
	.hinweis {
		margin: 0;
		overflow-wrap: anywhere;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
	}
	.fehler {
		display: grid;
		gap: var(--abstand-2);
		justify-items: start;
	}
</style>
