<script lang="ts">
	import MaterialMarke from '#lib/components/material/MaterialMarke.svelte';
	import { resolve } from '$app/paths';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import KachelWahl from '#lib/components/KachelWahl.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import { ORT_TEXT, materialListe, type Ort } from '#lib/demo/gruppenstunden.ts';
	import {
		LM_MINUTEN_MAX,
		LM_MINUTEN_MIN,
		lastMinute,
		neuWuerfeln,
		zufallAus,
		type LastMinuteEingabe,
		type LastMinutePhase
	} from '#lib/demo/lastMinute.ts';
	import { tempoVon } from '#lib/demo/spiele.ts';
	import { TEMPO_TEXT } from '#lib/demo/spielTempo.ts';
	import type { KalenderTermin } from '#lib/demo/termine.ts';
	import { programmSetzen } from '#lib/demo/wochenplan.svelte.ts';
	import { demo, gruppenstundeSpeichern } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Last-Minute-Stunde (Block C, 14.12.): Alter, Kinder, Ort und Minuten
	 * eingeben, darunter steht sofort ein Vorschlag aus Aufwärmen, Hauptteil
	 * und ruhigem Abschluss. Jede Phase lässt sich neu würfeln. Speichern legt
	 * die Stunde als Spielestunde in der Sammlung an; kommt der Dialog von
	 * einem Termin, liegt sie danach gleich auf diesem Termin.
	 */
	let {
		offen = $bindable(false),
		termin,
		ongespeichert
	}: {
		offen?: boolean;
		/** Vom Termin aus geöffnet: Minuten aus Beginn und Ende, Speichern legt sie darauf. */
		termin?: KalenderTermin;
		ongespeichert?: (id: string) => void;
	} = $props();

	const uid = $props.id();
	let alterVon = $state<number | null>(6);
	let alterBis = $state<number | null>(12);
	let kinder = $state<number | null>(12);
	let ort = $state<Ort>('drinnen');
	let minuten = $state<number | null>(60);
	let abends = $state(false);
	let saat = $state(1);

	const zahl = (n: number | null, sonst: number) =>
		typeof n === 'number' && Number.isFinite(n) ? n : sonst;

	/* Beim Öffnen: Minuten aus dem Termin, sonst eine Stunde; neuer Zufall. */
	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			if (termin?.ende) {
				const d = (new Date(termin.ende).getTime() - new Date(termin.start).getTime()) / 60_000;
				if (d >= LM_MINUTEN_MIN) minuten = Math.min(LM_MINUTEN_MAX, Math.round(d / 5) * 5);
			}
			saat = Math.floor(Math.random() * 1_000_000);
		}
		warOffen = offen;
	});

	const eingabe = $derived<LastMinuteEingabe>({
		alterVon: Math.min(zahl(alterVon, 6), zahl(alterBis, 12)),
		alterBis: Math.max(zahl(alterVon, 6), zahl(alterBis, 12)),
		kinder: Math.max(1, zahl(kinder, 12)),
		ort,
		minuten: Math.min(LM_MINUTEN_MAX, Math.max(LM_MINUTEN_MIN, zahl(minuten, 60))),
		abends
	});
	const ergebnis = $derived(lastMinute(eingabe, demo.spiele, zufallAus(saat)));

	/* Neu gewürfelte Phasen überschreiben den Vorschlag, bis sich die Eingaben ändern. */
	let gewuerfelt = $state<LastMinutePhase[] | null>(null);
	$effect.pre(() => {
		void ergebnis;
		gewuerfelt = null;
	});
	const phasen = $derived(gewuerfelt ?? (ergebnis.ok ? ergebnis.phasen : []));
	const summe = $derived(phasen.reduce((s, p) => s + p.minuten, 0));
	const material = $derived(materialListe({ material: [], phasen }, demo.spiele));
	const spielVon = (id: string) => demo.spiele.find((s) => s.id === id);

	function wuerfeln(i: number) {
		gewuerfelt = neuWuerfeln(phasen, i, eingabe, demo.spiele);
	}

	function pruefen() {
		const ok = ergebnis.ok && phasen.some((p) => p.spiele.length);
		// Der Hinweis mit den Vorschlägen steht schon da: hinführen statt stumm bleiben.
		if (!ok) document.getElementById(`lm-nichts-${uid}`)?.focus();
		return ok;
	}
	function speichern() {
		const tag = termin ? formatTag(termin.start) : null;
		const id = gruppenstundeSpeichern({
			titel: tag ? `Spielestunde ${tag}` : 'Last-Minute-Spielestunde',
			kurz: `Schnell zusammengestellt: ${phasen.flatMap((p) => p.spiele).length} Spiele, ${summe} Min`,
			ziel: 'Gemeinsam spielen: in Schwung kommen, Spaß haben, ruhig ausklingen.',
			art: 'spielestunde',
			anlass: 'ganzjaehrig',
			ort,
			abends,
			alterVon: eingabe.alterVon,
			alterBis: eingabe.alterBis,
			material: [],
			phasen: phasen.map((p) => ({
				titel: p.titel,
				minuten: p.minuten,
				text: p.text,
				spiele: [...p.spiele]
			})),
			dauer: summe
		});
		if (!id) return;
		if (termin) {
			programmSetzen(termin.id, { art: 'gruppenstunde', id });
			melden(`Für ${termin.titel} am ${tag} steht jetzt die Spielestunde im Plan.`);
		} else melden('Die Spielestunde steht jetzt in der Sammlung.');
		ongespeichert?.(id);
	}
</script>

<Bestaetigung
	bind:offen
	groesse="gross"
	icon="zap"
	titel="Last-Minute-Stunde"
	erklaerung="Ein paar Angaben, schon steht eine Stunde aus Spielen der Sammlung."
	bestaetigenText={termin ? 'Auf den Termin legen' : 'Als Idee speichern'}
	rueckmeldung="speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="formular">
		<section aria-labelledby="lm-wer-{uid}">
			<h3 class="ueberzeile" id="lm-wer-{uid}">Wer, wo, wie lange</h3>
			<div class="dialog-spalten">
				<div class="spalte">
					<fieldset class="reihe">
						<legend>Alter</legend>
						<div class="reihe-felder">
							<label class="unsichtbar" for="lm-von-{uid}">Alter von</label>
							<Stepper
								id="lm-von-{uid}"
								bezeichnung="Alter von"
								min={3}
								max={99}
								bind:wert={alterVon}
							/>
							<span aria-hidden="true">bis</span>
							<label class="unsichtbar" for="lm-bis-{uid}">Alter bis</label>
							<Stepper
								id="lm-bis-{uid}"
								bezeichnung="Alter bis"
								min={3}
								max={99}
								bind:wert={alterBis}
							/>
							<span aria-hidden="true">Jahre</span>
						</div>
					</fieldset>
					<fieldset class="reihe">
						<legend>Kinder</legend>
						<div class="reihe-felder">
							<label class="unsichtbar" for="lm-kinder-{uid}">Wie viele Kinder</label>
							<Stepper
								id="lm-kinder-{uid}"
								bezeichnung="Wie viele Kinder"
								min={1}
								max={80}
								bind:wert={kinder}
							/>
							<span aria-hidden="true">Kinder</span>
						</div>
					</fieldset>
					<fieldset class="reihe">
						<legend>Zeit</legend>
						<div class="reihe-felder">
							<label class="unsichtbar" for="lm-min-{uid}">Minuten</label>
							<Stepper
								id="lm-min-{uid}"
								bezeichnung="Minuten"
								min={LM_MINUTEN_MIN}
								max={LM_MINUTEN_MAX}
								schrittweite={15}
								bind:wert={minuten}
							/>
							<span aria-hidden="true">Min</span>
						</div>
					</fieldset>
				</div>
				<div class="spalte">
					<KachelWahl
						bezeichnung="Wo"
						bind:wert={ort}
						optionen={[
							{ wert: 'drinnen', text: ORT_TEXT.drinnen, icon: 'start' },
							{ wert: 'draussen', text: ORT_TEXT.draussen, icon: 'tree-pine' },
							{ wert: 'beides', text: 'Beides', icon: 'arrow-left-right' }
						]}
					/>
					<Schalter
						id="lm-abends-{uid}"
						label="Es ist dunkel"
						beschreibung="Dann kommen auch Nachtspiele in Frage."
						bind:an={abends}
					/>
				</div>
			</div>
		</section>

		<section class="vorschlag" aria-labelledby="lm-vor-{uid}">
			<div class="kopf">
				<h3 class="ueberzeile" id="lm-vor-{uid}">Vorschlag</h3>
				{#if ergebnis.ok}
					<span class="summe"><Icon name="clock" groesse={16} /> {summe} Min</span>
					<button type="button" class="leise" onclick={() => (saat += 1)}>
						<Icon name="shuffle" groesse={16} /> Ganz neu
					</button>
				{/if}
			</div>
			{#if !ergebnis.ok}
				<div class="nichts" role="status" tabindex="-1" id="lm-nichts-{uid}">
					<Icon name="circle-info" groesse={20} />
					<div>
						<b>Dafür findet sich gerade nichts.</b>
						<p>Versuch es mit: {ergebnis.lockern.join(', ')}.</p>
					</div>
				</div>
			{:else}
				<ol class="phasen" aria-live="polite">
					{#each phasen as p, i (p.art)}
						<li class="phase" data-art={p.art}>
							<div class="phase-kopf">
								<b>{p.titel}</b>
								<span class="min">{p.minuten} Min</span>
								<button
									type="button"
									class="werkzeug-knopf"
									aria-label="{p.titel} neu würfeln"
									title="Neu würfeln"
									onclick={() => wuerfeln(i)}><Icon name="shuffle" groesse={18} /></button
								>
							</div>
							{#if p.spiele.length}
								<ul class="spiele" aria-label="Spiele im {p.titel}">
									{#each p.spiele as id (id)}
										{@const s = spielVon(id)}
										{#if s}
											<li>
												<Icon name="spiele" groesse={16} />
												<a href={resolve('/spiele/[id]', { id })} target="_blank" rel="noopener"
													>{s.titel}</a
												>
												<span class="meta">{s.dauer} Min · {TEMPO_TEXT[tempoVon(s)]}</span>
											</li>
										{/if}
									{/each}
								</ul>
							{:else}
								<p class="ersatz">{p.text}</p>
							{/if}
						</li>
					{/each}
				</ol>
				{#if material.length}
					<div class="material">
						<span class="aus-titel" id="lm-mat-{uid}"
							><Icon name="list-checks" groesse={16} /> Das braucht ihr</span
						>
						<ul aria-labelledby="lm-mat-{uid}">
							{#each material as m (m.text)}<li>
									{m.text}
									<MaterialMarke zeile={m.text} />
								</li>{/each}
						</ul>
					</div>
				{/if}
			{/if}
		</section>
	</div>
</Bestaetigung>

<style>
	.formular {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
		color: var(--text);
	}
	section {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.spalte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.ueberzeile {
		margin: 0;
		font-family: var(--schrift-text);
		font-size: var(--text-ueberzeile);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--akzent);
	}
	.reihe {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	.reihe legend {
		padding: 0;
		margin-bottom: var(--abstand-1);
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.reihe-felder {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.kopf .ueberzeile {
		margin-right: auto;
	}
	.summe {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px var(--abstand-3);
		border-radius: var(--radius-pille);
		background: var(--flaeche-zart);
		color: var(--akzent);
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.leise {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		font: inherit;
		font-size: var(--text-mittel);
		font-weight: 700;
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.leise:hover {
		background: var(--flaeche-zart);
	}
	.phasen {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 900px) {
		.phasen {
			grid-template-columns: 1fr 1.4fr 1fr;
			align-items: start;
		}
	}
	.phase {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-top: 4px solid var(--akzent);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		min-width: 0;
	}
	.phase[data-art='abschluss'] {
		border-top-color: color-mix(in srgb, var(--akzent) 55%, var(--flaeche));
	}
	.phase-kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.phase-kopf .min {
		margin-right: auto;
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.werkzeug-knopf {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: none;
		border-radius: var(--radius-mittel);
		background: transparent;
		color: var(--akzent);
		cursor: pointer;
		transition: background-color 0.15s;
	}
	.werkzeug-knopf:hover {
		background: var(--flaeche-zart);
	}
	.werkzeug-knopf:focus-visible,
	.leise:focus-visible,
	.spiele a:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	.spiele {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.spiele li {
		display: grid;
		grid-template-columns: 16px minmax(0, 1fr);
		column-gap: var(--abstand-2);
		align-items: start;
	}
	.spiele li > :global(svg) {
		margin-top: 3px;
		color: var(--akzent);
	}
	.spiele a {
		color: var(--text);
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.meta {
		grid-column: 2;
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.ersatz {
		margin: 0;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.material {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--flaeche-zart);
	}
	.aus-titel {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-weight: 700;
		font-size: var(--text-mittel);
		color: var(--akzent);
	}
	.material ul {
		margin: 0;
		padding-left: 1.2em;
		columns: 2 14em;
		font-size: var(--text-mittel);
	}
	.nichts {
		display: flex;
		gap: var(--abstand-3);
		padding: var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.unsichtbar {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.nichts p {
		margin: 4px 0 0;
	}
</style>
