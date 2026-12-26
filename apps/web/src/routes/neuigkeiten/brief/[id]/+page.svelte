<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick, untrack } from 'svelte';
	import DruckStil from '#lib/components/DruckStil.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import RueckLink from '#lib/components/RueckLink.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import BriefBlatt from '#lib/components/briefe/BriefBlatt.svelte';
	import { briefEmpfaengerText } from '#lib/demo/neuigkeitenJetzt.svelte.ts';
	import { postErreichbar, postLaden } from '#lib/echt/post.svelte.ts';
	import { zusagenLaden } from '#lib/echt/zusagen.svelte.ts';
	import { abendVorbei } from '#lib/elternbriefe/elternabend.ts';
	import { briefWerte, fuellenText } from '#lib/elternbriefe/platzhalter.ts';
	import {
		abendZu,
		antworten,
		kannAntworten as antwortMoeglich,
		leseBrief,
		meineAntwort
	} from '#lib/post/brief.svelte.ts';
	import { alsGelesen, istGelesen, nichtGelesen } from '#lib/post/meine.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import { darfFotoSeiteAendern, demoJetzt } from '#lib/demo/zustand.svelte.ts';
	import { meineKinder } from '#lib/demo/familie.svelte.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { fotoStand } from '#lib/verwaltung/fotos.ts';
	import { FOTO_ZUSTIMMUNG } from '#lib/verwaltung/fotoZustimmung.ts';

	/*
	 * Ein Elternbrief zum Lesen (Block F1): dasselbe Blatt wie im Druck, in der
	 * App mit echten Knöpfen statt Abschnitt zum Abtrennen (Anmeldung im Hub,
	 * Foto-Zustimmung im Stammblatt). „Gelesen“ wie bei den Infos der Leitung,
	 * mit Rückgängig. Die Leitung sieht den Brief ohne „Gelesen“.
	 */
	let { data }: { data: { id: string } } = $props();

	const quelle = leseBrief(() => data.id);
	const lese = $derived(quelle.wert);
	const sichtbar = $derived(lese?.brief);
	const kontext = $derived(lese?.kontext);
	const titel = $derived(
		sichtbar && kontext ? fuellenText(sichtbar.titel, briefWerte(sichtbar, kontext)) : ''
	);
	const aktionId = $derived(sichtbar?.bezug.art === 'aktion' ? sichtbar.bezug.id : undefined);
	/** Ging der Brief an die eigene Familie? Sonst liest die Leitung mit. */
	const eltern = $derived(!!lese?.bekommt);

	let laedt = $state(geraet.echt);
	async function laden() {
		laedt = true;
		await Promise.all([postLaden(), quelle.laden(), zusagenLaden()]);
		laedt = false;
	}
	$effect(() => {
		void data.id;
		if (geraet.echt) void untrack(laden);
	});
	// Foto-Zustimmung: je eigenem Kind der Stand und ein Weg direkt zum Dialog.
	const heute = demoStichtag(tagSchluessel(new Date()));
	const fotoKinder = $derived(
		eltern
			? meineKinder().map((kind) => ({
					kind,
					stand: fotoStand(kind, heute),
					// Nur wo dieses Konto die Eltern-Seite ändern darf (nicht z. B. bei
					// einem Mitglied ab 18, das allein entscheidet): sonst nur der Stand.
					aendern: darfFotoSeiteAendern(kind, 'eltern', heute)
				}))
			: []
	);
	const STAND = {
		ja: { icon: 'circle-check', text: 'Zugestimmt' },
		nein: { icon: 'circle-x', text: 'Keine Fotos' },
		offen: { icon: 'circle-alert', text: 'Noch offen' }
	} as const;
	const gelesen = $derived(!!sichtbar && eltern && istGelesen('brief', sichtbar.id));

	// Block F2: Zusage zum Elternabend, je Familie, bis zum Tag des Abends.
	const abend = $derived(lese && abendZu(lese));
	const meine = $derived(lese && meineAntwort(lese));
	const kannAntworten = $derived(!!lese && antwortMoeglich(lese));

	const zeit = new Intl.DateTimeFormat('de-AT', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});

	async function drucken() {
		await tick();
		window.print();
	}
</script>

<svelte:head>
	<title>{titel || 'Elternbrief'} · Jungschar-Hub</title>
</svelte:head>

<div class="seite">
	<RueckLink
		href={resolve('/neuigkeiten')}
		text="Neuigkeiten"
		bezeichnung="Zurück zu den Neuigkeiten"
	/>

	{#snippet rueckmeldung(frage: string)}
		<section class="antwort" aria-label="Rückmeldung">
			<p class="antwort-frage">{frage}</p>
			{#if aktionId}
				<p class="antwort-text">Du meldest dich direkt im Hub an, ganz ohne Zettel.</p>
				<a class="antwort-knopf" href={resolve('/aktionen/[id]', { id: aktionId })}
					><Icon name="aktionen" groesse={18} />Zur Anmeldung</a
				>
			{:else}
				<p class="antwort-text">
					Gebt der Leitung bitte in der nächsten Gruppenstunde Bescheid, oder druckt den Brief aus
					und gebt den Abschnitt ab.
				</p>
			{/if}
		</section>
	{/snippet}

	{#snippet foto()}
		<section class="antwort" aria-label={FOTO_ZUSTIMMUNG.titel}>
			<p class="antwort-frage"><Icon name="camera" groesse={18} />{FOTO_ZUSTIMMUNG.titel}</p>
			<p class="antwort-text">{FOTO_ZUSTIMMUNG.einleitung}</p>
			<ul class="antwort-liste">
				{#each FOTO_ZUSTIMMUNG.umfang as u (u)}<li>{u}</li>{/each}
			</ul>
			<p class="antwort-text leise">{FOTO_ZUSTIMMUNG.versprechen.join(' ')}</p>
			{#if eltern && fotoKinder.length}
				<ul class="foto-kinder">
					{#each fotoKinder as f (f.kind.id)}
						<li>
							<span class="foto-name">{f.kind.vorname}</span>
							<span class="foto-stand" data-stand={f.stand}>
								<Icon name={STAND[f.stand].icon} groesse={16} />{STAND[f.stand].text}
							</span>
							{#if f.aendern}<a
									class="antwort-knopf"
									href="{resolve('/mehr/kinder/[kind]', { kind: f.kind.id })}?fotos"
									aria-label="Zur Foto-Zustimmung von {f.kind.vorname}"
									><Icon name="camera" groesse={18} />Zur Foto-Zustimmung</a
								>{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/snippet}

	{#snippet zusage()}
		<section class="antwort" aria-label="Zusage zum Elternabend">
			<p class="antwort-frage"><Icon name="calendar-check" groesse={18} />Kommst du?</p>
			{#if kannAntworten}
				<div class="zusage-wahl" role="group" aria-label="Deine Antwort">
					<button
						type="button"
						class="zusage-knopf"
						data-antwort="ja"
						aria-pressed={meine === 'ja'}
						onclick={() => lese && void antworten(lese, 'ja')}
						><Icon name="circle-check" groesse={18} />Wir kommen</button
					>
					<button
						type="button"
						class="zusage-knopf"
						data-antwort="nein"
						aria-pressed={meine === 'nein'}
						onclick={() => lese && void antworten(lese, 'nein')}
						><Icon name="circle-x" groesse={18} />Wir kommen nicht</button
					>
				</div>
				<p class="antwort-text" aria-live="polite">
					{#if meine === 'ja'}
						Schön, dass du kommst! Ändern geht bis zum Tag des Elternabends.
					{:else if meine === 'nein'}
						Danke für deine Rückmeldung. Ändern geht bis zum Tag des Elternabends.
					{:else}
						Ein Tipp genügt, ganz ohne Zettel.
					{/if}
				</p>
			{:else if eltern && meine}
				<p class="antwort-text">
					{meine === 'ja' ? 'Du hast zugesagt.' : 'Du hast abgesagt.'}
				</p>
			{:else if eltern && abend && abendVorbei(abend, tagSchluessel(demoJetzt()))}
				<p class="antwort-text">Der Elternabend ist vorbei.</p>
			{:else if eltern}
				<p class="antwort-text">Gib der Leitung bitte Bescheid, ob du kommst.</p>
			{:else}
				<p class="antwort-text">
					Die Familien antworten hier mit „Wir kommen“ oder „Wir kommen nicht“.
				</p>
			{/if}
		</section>
	{/snippet}

	{#if !sichtbar || !kontext}
		<SeitenKopf titel="Elternbrief" />
		{#if laedt}
			<p role="status">Der Brief wird geladen …</p>
		{:else if quelle.fehlt === 'netz' || (geraet.echt && !postErreichbar())}
			<Leer
				bild="wegweiser"
				titel="Der Brief ist gerade nicht erreichbar"
				text="Prüfe deine Internetverbindung und versuche es noch einmal."
			/>
			<Knopf variante="neben" onclick={() => void laden()}>Noch einmal versuchen</Knopf>
		{:else}
			<Leer
				bild="wegweiser"
				titel="Diesen Brief gibt es nicht"
				text="Vielleicht hat die Leitung ihn zurückgezogen, oder er ging an eine andere Gruppe."
			/>
		{/if}
	{:else}
		<header class="kopf">
			<p class="ueber">
				<Icon name="mail-open" groesse={16} />
				Elternbrief
			</p>
			<h1>{titel}</h1>
			<p class="meta">
				Von {sichtbar.verschickt!.von}, {briefEmpfaengerText(sichtbar)}, am
				{zeit.format(new Date(sichtbar.verschickt!.zeit))}
			</p>
			<div class="kopf-aktionen">
				<Knopf variante="neben" onclick={drucken}
					><Icon name="printer" groesse={18} /> Drucken</Knopf
				>
				{#if eltern && gelesen}
					<span class="gelesen-marke"><Icon name="check" groesse={16} /> Gelesen</span>
				{/if}
			</div>
		</header>

		<div class="blatt-rahmen">
			<BriefBlatt brief={sichtbar} {kontext} modus="lesen" {rueckmeldung} {foto} {zusage} />
		</div>

		{#if eltern}
			<div class={['bestaetigen', { fertig: gelesen }]}>
				{#if gelesen}
					<p><Icon name="check" groesse={18} /> Du hast den Brief als gelesen markiert.</p>
					<Knopf variante="leise" onclick={() => void nichtGelesen('brief', sichtbar.id)}
						>Doch nicht gelesen</Knopf
					>
				{:else}
					<p>Alles gelesen? Dann tipp kurz auf „Gelesen“.</p>
					<Knopf variante="haupt" onclick={() => void alsGelesen('brief', sichtbar.id)}
						><Icon name="check" groesse={18} /> Gelesen</Knopf
					>
				{/if}
			</div>
		{/if}

		<DruckStil />
		<div class="druck druck-blatt">
			<BriefBlatt brief={sichtbar} {kontext} modus="druck" />
		</div>
	{/if}
</div>

<style>
	.seite {
		max-width: 820px;
		margin: 0 auto;
	}
	.kopf {
		margin-bottom: var(--abstand-4);
	}
	.ueber {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin: 0 0 4px;
		color: var(--zweit-text);
		font-size: var(--text-etikett);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	h1 {
		margin: 0;
		font-family: var(--schrift-anzeige, inherit);
		font-weight: 400;
		font-size: clamp(1.6rem, 3.4vw, 2.2rem);
		line-height: 1.15;
		text-wrap: balance;
	}
	.meta {
		margin: 6px 0 0;
		color: var(--text-leise);
	}
	.kopf-aktionen {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		margin-top: var(--abstand-3);
	}
	.gelesen-marke {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 6px 12px;
		border-radius: 999px;
		background: var(--erfolg-flaeche);
		color: var(--erfolg);
		font-weight: 700;
		font-size: var(--text-klein);
	}
	.blatt-rahmen {
		container-type: inline-size;
	}
	.antwort {
		margin: 1.2em 0;
		padding: 1em 1.2em;
		border: 1px solid color-mix(in srgb, var(--blatt-akzent, #0b5b62) 35%, transparent);
		border-radius: 12px;
		background: color-mix(in srgb, var(--blatt-akzent, #0b5b62) 6%, transparent);
	}
	.antwort-frage {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0 0 0.4em;
		font-weight: 700;
	}
	.antwort-text {
		margin: 0 0 0.6em;
	}
	.antwort-liste {
		margin: 0 0 0.6em;
		padding-left: 1.2em;
	}
	.leise {
		opacity: 0.8;
		font-size: 0.92em;
	}
	.foto-kinder {
		display: grid;
		gap: 10px;
		margin: 4px 0 0;
		padding: 0;
		list-style: none;
	}
	.foto-kinder li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 12px;
		padding-top: 10px;
		border-top: 1px solid rgb(0 0 0 / 12%);
	}
	.foto-name {
		font-weight: 700;
	}
	.foto-stand {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 3px 10px;
		border-radius: var(--radius-pille);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	/* Das Blatt ist auch im dunklen Modus hell: feste, helle Papierfarben. */
	.foto-stand[data-stand='ja'] {
		background: #e2f2e6;
		color: #1d6337;
	}
	.foto-stand[data-stand='nein'] {
		background: #ecedec;
		color: #4b5250;
	}
	.foto-stand[data-stand='offen'] {
		background: #fcefd4;
		color: #7f5200;
	}
	.foto-kinder .antwort-knopf {
		margin-left: auto;
	}
	.antwort-knopf {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 18px;
		border-radius: var(--radius-knopf, 10px);
		background: var(--blatt-akzent, #0b5b62);
		color: #fff;
		font-weight: 700;
		text-decoration: none;
	}
	.antwort-knopf:hover {
		background: color-mix(in srgb, var(--blatt-akzent, #0b5b62) 85%, #000);
	}
	.zusage-wahl {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 0.4em 0 0.6em;
	}
	/* Auf dem hellen Blatt: feste Papierfarben, gewählt kräftig gefüllt. */
	.zusage-knopf {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 18px;
		border: 1.5px solid #b9c9c7;
		border-radius: var(--radius-knopf, 10px);
		background: #fff;
		color: #2b2a28;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.zusage-knopf:hover {
		border-color: var(--blatt-akzent, #0b5b62);
	}
	.zusage-knopf[data-antwort='ja'][aria-pressed='true'] {
		border-color: #1d6337;
		background: #1d6337;
		color: #fff;
	}
	.zusage-knopf[data-antwort='nein'][aria-pressed='true'] {
		border-color: #4b5250;
		background: #4b5250;
		color: #fff;
	}
	.zusage-knopf:focus-visible,
	.antwort-knopf:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.bestaetigen {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--abstand-2) var(--abstand-4);
		margin-top: var(--abstand-4);
		padding: var(--abstand-3) var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-gross);
		background: var(--flaeche);
	}
	.bestaetigen p {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-weight: 700;
	}
	.bestaetigen.fertig p {
		color: var(--erfolg);
	}
	.druck-blatt {
		display: none;
	}
	@media print {
		.druck-blatt {
			display: block !important;
		}
	}
</style>
