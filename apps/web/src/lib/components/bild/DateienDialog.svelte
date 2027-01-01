<script lang="ts" module>
	import type { IconName } from '#lib/icons.ts';

	/** Fertiges Dokument, falls gerade kein eigenes da ist. */
	export type DokumentVorlage = { name: string; pfad: string; text: string; icon: IconName };
</script>

<script lang="ts">
	import { asset } from '$app/paths';
	import { onDestroy } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { dateiFehler, istPdf, ohneEndung, type DateiArt, type Posten } from '#lib/dateien.ts';
	import { istFilm } from '#lib/film.ts';
	import { dateigroesse } from '#lib/dateigroesse.ts';
	import { mehrzahl } from '#lib/format.ts';

	/*
	 * Dateien wählen, in Ruhe ansehen, dann hochladen (Entscheidung 0029). Bis
	 * zum Hauptknopf bleibt alles am Gerät: Jede Datei steht mit Vorschau, Name
	 * und Größe in der Liste und lässt sich umbenennen oder herausnehmen. Was
	 * hochgeladen ist, verschwindet aus der Liste. Was nicht klappt, bleibt mit
	 * dem Grund stehen und geht mit dem nächsten Tipp noch einmal.
	 */
	let {
		offen = $bindable(false),
		art,
		titel,
		erklaerung,
		hoechstens,
		vorlagen = [],
		senden,
		onfertig
	}: {
		offen?: boolean;
		art: DateiArt;
		titel: string;
		erklaerung: string;
		/** So viele passen noch dazu. */
		hoechstens: number;
		vorlagen?: readonly DokumentVorlage[];
		/** Ergebnis: Fehlertext oder nichts. */
		senden: (p: Posten) => Promise<string | undefined>;
		/** Nach jedem Durchgang, in dem etwas hochgeladen wurde. */
		onfertig: (anzahl: number) => void;
	} = $props();

	const uid = $props.id();
	const foto = $derived(art === 'foto');
	const NAME_MAX = $derived(foto ? 120 : 76);
	let liste = $state<Posten[]>([]);
	let ziehtUeber = $state(0);
	let hinweis = $state('');
	let sendet = $state(false);
	let nummer = $state(0);
	let insgesamt = $state(0);
	let gesendet = $state(false);
	/** Kaputte oder nicht darstellbare Vorschau: dann steht ein Symbol da. */
	const vorschau = new SvelteMap<string, string>();

	const summe = $derived(liste.reduce((s, p) => s + p.datei.size, 0));
	const wort = (n: number) =>
		foto ? mehrzahl(n, 'Foto', 'Fotos') : mehrzahl(n, 'Datei', 'Dateien');
	const ohneName = (p: Posten) => !foto && !p.name.trim();

	function vorschauWeg(id: string) {
		const url = vorschau.get(id);
		if (url) URL.revokeObjectURL(url);
		vorschau.delete(id);
	}
	function leeren() {
		for (const p of liste) vorschauWeg(p.id);
		liste = [];
		hinweis = '';
		gesendet = false;
	}
	onDestroy(leeren);
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) leeren();
		warOffen = offen;
	});

	function dazu(dateien: readonly File[]) {
		if (sendet) return;
		hinweis = '';
		for (const datei of dateien) {
			const nein = dateiFehler(datei, art);
			if (nein) {
				hinweis = `„${datei.name}“: ${nein}`;
				continue;
			}
			// Dieselbe Datei zweimal gewählt ist fast immer ein Versehen.
			if (liste.some((p) => p.datei.name === datei.name && p.datei.size === datei.size)) continue;
			if (liste.length >= hoechstens) {
				hinweis = `Mehr als ${wort(hoechstens)} gehen hier nicht.`;
				break;
			}
			const id = crypto.randomUUID();
			// Der Name eines Fotos sagt niemandem etwas, darum bleibt die Unterschrift leer.
			liste.push({
				id,
				datei,
				name: foto ? '' : ohneEndung(datei.name).slice(0, NAME_MAX),
				stand: 'bereit'
			});
			if (!istPdf(datei) && !istFilm(datei)) vorschau.set(id, URL.createObjectURL(datei));
		}
	}
	function heraus(id: string) {
		vorschauWeg(id);
		liste = liste.filter((p) => p.id !== id);
		hinweis = '';
	}
	function gewaehlt(e: Event & { currentTarget: HTMLInputElement }) {
		dazu([...(e.currentTarget.files ?? [])]);
		// Dieselbe Datei soll sich noch einmal wählen lassen.
		e.currentTarget.value = '';
	}
	async function vorlageNehmen(v: DokumentVorlage) {
		try {
			const r = await fetch(asset(v.pfad as Parameters<typeof asset>[0]));
			if (!r.ok) throw new Error();
			dazu([new File([await r.blob()], `${v.name}.pdf`, { type: 'application/pdf' })]);
		} catch {
			hinweis = 'Die Vorlage ließ sich gerade nicht laden.';
		}
	}

	const mitDatei = (e: DragEvent) => offen && !!e.dataTransfer?.types.includes('Files');
	function abgelegt(e: DragEvent) {
		if (!mitDatei(e)) return;
		e.preventDefault();
		ziehtUeber = 0;
		dazu([...(e.dataTransfer?.files ?? [])]);
	}
	function eingefuegt(e: ClipboardEvent) {
		const dateien = [...(e.clipboardData?.files ?? [])];
		if (!offen || !dateien.length) return;
		e.preventDefault();
		dazu(dateien);
	}

	function pruefen() {
		gesendet = true;
		if (!liste.length) hinweis = foto ? 'Wähle zuerst Fotos.' : 'Wähle zuerst eine Datei.';
		return liste.length > 0 && !liste.some(ohneName);
	}
	async function hochladen(): Promise<string | undefined> {
		sendet = true;
		hinweis = '';
		const alle = [...liste];
		insgesamt = alle.length;
		let fertig = 0;
		for (const [i, p] of alle.entries()) {
			nummer = i + 1;
			p.stand = 'laeuft';
			p.fehler = await senden(p);
			if (p.fehler) p.stand = 'fehler';
			else {
				fertig++;
				vorschauWeg(p.id);
				liste = liste.filter((x) => x.id !== p.id);
			}
		}
		sendet = false;
		if (fertig) onfertig(fertig);
		if (!liste.length) return undefined;
		return `${wort(liste.length)} ${liste.length === 1 ? 'fehlt' : 'fehlen'} noch. Tippe noch einmal auf „Hochladen“ oder nimm sie heraus.`;
	}
</script>

<svelte:window
	ondragenter={(e) => mitDatei(e) && ziehtUeber++}
	ondragleave={(e) => mitDatei(e) && (ziehtUeber = Math.max(0, ziehtUeber - 1))}
	ondragover={(e) => mitDatei(e) && e.preventDefault()}
	ondrop={abgelegt}
	onpaste={eingefuegt}
/>

{#snippet waehlen(text: string)}
	<label class="weg">
		<input
			type="file"
			multiple
			accept={foto ? 'image/*,video/*' : 'application/pdf,image/*'}
			disabled={sendet}
			onchange={gewaehlt}
		/>
		<Icon name={foto ? 'galerie' : 'paperclip'} groesse={18} />
		{text}
	</label>
{/snippet}

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="upload"
	{titel}
	{erklaerung}
	bestaetigenText={liste.length > 1 ? `${wort(liste.length)} hochladen` : 'Hochladen'}
	{pruefen}
	absenden={hochladen}
>
	<div class="inhalt">
		<div
			class="flaeche"
			class:ziehen={ziehtUeber > 0}
			class:schmal={liste.length > 0}
			role="group"
			aria-label="Dateien wählen"
		>
			{#if !liste.length || ziehtUeber > 0}
				<span class="kachel" aria-hidden="true"><Icon name="upload" groesse={24} /></span>
				<div class="worte">
					<strong class="nur-maus"
						>{ziehtUeber > 0
							? 'Jetzt loslassen'
							: foto
								? 'Fotos hierher ziehen'
								: 'Dateien hierher ziehen'}</strong
					>
					<strong class="nur-finger">{foto ? 'Fotos vom Handy' : 'Dateien vom Handy'}</strong>
					<span class="leise"
						>{foto
							? 'Auch viele auf einmal, Videos bis 2 Minuten.'
							: 'PDF oder Bild, höchstens 10 MB.'}</span
					>
				</div>
			{/if}
			<div class="wege">
				<label class="weg nur-finger">
					<input
						type="file"
						accept="image/*"
						capture="environment"
						disabled={sendet}
						onchange={gewaehlt}
					/>
					<Icon name="camera" groesse={18} /> Foto machen
				</label>
				{@render waehlen(
					liste.length ? 'Weitere hinzufügen' : foto ? 'Fotos wählen' : 'Datei wählen'
				)}
			</div>
		</div>
		{#if hinweis}<p class="fehler" role="alert">{hinweis}</p>{/if}

		{#if liste.length}
			<div class="kopf">
				<strong>{wort(liste.length)}</strong>
				<span class="leise">{dateigroesse(summe)}</span>
			</div>
			<ul class="liste">
				{#each liste as p (p.id)}
					{@const bild = vorschau.get(p.id)}
					<li class={p.stand}>
						<span class="bild">
							{#if bild}
								<img
									src={bild}
									alt=""
									decoding="async"
									loading="lazy"
									onerror={() => vorschauWeg(p.id)}
								/>
							{:else}
								<Icon
									name={istPdf(p.datei) ? 'file-text' : istFilm(p.datei) ? 'play' : 'galerie'}
									groesse={22}
								/>
							{/if}
						</span>
						<div class="angaben">
							<input
								class="name"
								type="text"
								maxlength={NAME_MAX}
								autocomplete="off"
								placeholder={foto ? 'Bildunterschrift (freiwillig)' : 'Name'}
								aria-label="{foto ? 'Bildunterschrift' : 'Name'}: {p.datei.name}"
								aria-invalid={gesendet && ohneName(p) ? 'true' : undefined}
								disabled={sendet}
								bind:value={p.name}
							/>
							{#if p.stand === 'laeuft'}
								{#if p.prozent !== undefined}
									<progress max="100" value={p.prozent} aria-label="Video wird verkleinert"
									></progress>
								{:else}<span class="balken" aria-hidden="true"></span>{/if}
							{:else if p.fehler}
								<span class="fehler klein">{p.fehler}</span>
							{:else if gesendet && ohneName(p)}
								<span class="fehler klein">Bitte gib einen Namen ein.</span>
							{:else}
								<span class="leise datei">{p.datei.name} · {dateigroesse(p.datei.size)}</span>
							{/if}
						</div>
						<button
							type="button"
							class="weg-knopf"
							aria-label="Herausnehmen: {p.name || p.datei.name}"
							disabled={sendet}
							onclick={() => heraus(p.id)}><Icon name="trash" groesse={18} /></button
						>
					</li>
				{/each}
			</ul>
		{/if}
		{#if sendet}
			<div class="fortschritt">
				<span role="status">{nummer} von {insgesamt} …</span>
				<progress max={insgesamt} value={nummer - 1} aria-label="Hochladen"></progress>
			</div>
		{/if}

		{#if vorlagen.length && !sendet}
			<section aria-labelledby="vorlagen-{uid}">
				<h3 id="vorlagen-{uid}">Oder nimm eine Vorlage</h3>
				<ul class="vorlagen">
					{#each vorlagen as v (v.pfad)}
						<li>
							<button type="button" onclick={() => void vorlageNehmen(v)}>
								<Icon name={v.icon} groesse={20} />
								<span><strong>{v.name}</strong><small>{v.text}</small></span>
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
</Bestaetigung>

<style>
	.inhalt {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.flaeche {
		display: flex;
		align-items: center;
		gap: var(--abstand-3) var(--abstand-4);
		padding: var(--abstand-4);
		border: 1.5px dashed var(--farbe-petrol-500);
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}
	.flaeche.schmal {
		padding: var(--abstand-2) var(--abstand-3);
	}
	.flaeche.ziehen {
		border-style: solid;
		border-color: var(--akzent);
		background: var(--akzent-hell);
		box-shadow: inset 0 0 0 2px var(--akzent);
	}
	.kachel {
		flex: none;
		display: grid;
		place-items: center;
		width: 52px;
		height: 52px;
		border-radius: 50%;
		background: var(--flaeche);
		color: var(--akzent);
		box-shadow: 0 0 0 1px var(--farbe-linie);
	}
	.worte {
		flex: 1 1 0;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.wege {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	/* Sieht aus wie ein Knopf, ist aber ein echtes Dateifeld. */
	.weg {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--akzent);
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
	}
	.weg:hover {
		background: var(--akzent-hell);
	}
	.weg:has(:focus-visible) {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.weg:has(:disabled) {
		border-color: var(--farbe-linie);
		color: var(--text-leise);
		cursor: default;
	}
	.weg input {
		position: absolute;
		inset: 0;
		width: 100%;
		opacity: 0;
		cursor: inherit;
		font-size: 0;
	}
	.kopf {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
	}
	.liste,
	.vorlagen {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.liste {
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		overflow: hidden;
	}
	.liste li {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-2) var(--abstand-2) var(--abstand-2) var(--abstand-3);
		/* Bei hundert Fotos rechnet der Browser nur, was man sieht. */
		content-visibility: auto;
		contain-intrinsic-size: auto 72px;
	}
	.liste li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.liste li.laeuft {
		background: var(--akzent-hell);
	}
	.bild {
		flex: none;
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		overflow: hidden;
		border-radius: var(--radius-klein);
		background: var(--akzent-hell);
		color: var(--akzent);
	}
	.bild img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.angaben {
		flex: 1 1 0;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.name {
		width: 100%;
		min-height: 36px;
		padding: 0 var(--abstand-2);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein);
		background: var(--flaeche);
		color: inherit;
		font: inherit;
	}
	.name[aria-invalid='true'] {
		border-color: var(--warnung);
	}
	.datei {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.weg-knopf {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 50%;
		background: none;
		color: var(--text-leise);
		cursor: pointer;
	}
	.weg-knopf:hover:enabled {
		background: var(--flaeche-zart);
		color: var(--warnung);
	}
	.weg-knopf:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-weight: 700;
	}
	.klein {
		font-size: var(--text-klein);
	}
	.balken {
		position: relative;
		height: 6px;
		margin-block: 5px;
		overflow: hidden;
		border-radius: 3px;
		background: var(--farbe-linie);
	}
	.balken::after {
		content: '';
		position: absolute;
		inset: 0 60% 0 0;
		border-radius: inherit;
		background: var(--akzent);
		animation: laufen 1.2s ease-in-out infinite alternate;
	}
	@keyframes laufen {
		to {
			translate: 150% 0;
		}
	}
	.fortschritt {
		position: sticky;
		bottom: 0;
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-2) 0;
		background: var(--flaeche);
		font-weight: 700;
		white-space: nowrap;
	}
	progress {
		flex: 1;
		height: 8px;
		accent-color: var(--akzent);
	}
	h3 {
		margin: var(--abstand-2) 0;
		font-family: inherit;
		font-size: var(--text-mittel);
	}
	.vorlagen {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr));
		gap: var(--abstand-2);
	}
	.vorlagen button {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		width: 100%;
		min-height: 56px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.vorlagen button:hover {
		border-color: var(--akzent);
		background: var(--akzent-hell);
	}
	.vorlagen button > :global(svg) {
		flex: none;
		color: var(--akzent);
	}
	.vorlagen span {
		display: flex;
		flex-direction: column;
	}
	.vorlagen small {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	/* Mit der Maus wird gezogen, mit dem Finger fotografiert. */
	.nur-finger {
		display: none;
	}
	@media (pointer: coarse) {
		.nur-maus {
			display: none;
		}
		.nur-finger {
			display: block;
		}
		.weg.nur-finger {
			display: inline-flex;
		}
	}
	/* Schmal: Knöpfe über die ganze Breite, gut mit dem Daumen zu treffen. */
	@media (max-width: 599px) {
		.flaeche {
			flex-wrap: wrap;
		}
		.wege {
			flex-basis: 100%;
		}
		.weg {
			flex: 1 1 0;
			padding: 0 var(--abstand-2);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.balken::after {
			animation: none;
			inset: 0;
			opacity: 0.5;
		}
	}
</style>
