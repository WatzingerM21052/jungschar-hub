<!--
	Kategorien je Lager einstellen (Wunsch 20.12.2026), gemeinsam für Kassa
	und Packliste: umbenennen direkt im Feld, ziehen oder per Menü sortieren,
	hinzufügen, entfernen. Der Dialog arbeitet auf einer Kopie, gespeichert
	wird alles auf einmal (ein Rückgängig). Wird `ausblendbar` gesetzt,
	verschwinden benutzte Einträge nicht, sie werden nur ausgeblendet.
-->
<script lang="ts" module>
	import type { IconName } from '../../../icons';

	export type KategorieEintrag = {
		id: string;
		name: string;
		/** Art (z. B. Einnahme oder Ausgabe), passend zu `arten`. */
		art?: string;
		aus?: boolean;
		/** Wie oft die Kategorie benutzt wird (Buchungen, Posten). */
		anzahl: number;
	};
	/** `dazu`: Text am Knopf für neue Einträge dieser Art („Für Ausgaben“). */
	export type KategorieArt = { id: string; text: string; icon: IconName; dazu: string };
</script>

<script lang="ts">
	import { flip } from 'svelte/animate';
	import { tick } from 'svelte';
	import Bestaetigung from '../../Bestaetigung.svelte';
	import Icon from '../../Icon.svelte';
	import MehrMenue from '../../MehrMenue.svelte';
	import { KATEGORIE_GRENZEN, kategorieNameFehler } from '../../../demo/lagerorga';
	import { zieher } from '../../../ziehen.svelte';

	let {
		offen = $bindable(false),
		titel,
		erklaerung,
		eintraege,
		arten,
		ausblendbar = false,
		zaehlwort,
		listeFehler,
		onspeichern
	}: {
		offen?: boolean;
		titel: string;
		erklaerung?: string;
		eintraege: KategorieEintrag[];
		/** Arten für neue Einträge (je ein Knopf), sonst ein Knopf „Kategorie“. */
		arten?: KategorieArt[];
		ausblendbar?: boolean;
		/** „3 Buchungen“, „1 Posten“ … */
		zaehlwort: (n: number) => string;
		/** Prüfung der ganzen Liste (Regeln aus dem Modell). */
		listeFehler: (liste: KategorieEintrag[]) => string | undefined;
		onspeichern: (liste: KategorieEintrag[]) => void;
	} = $props();

	const uid = $props.id();
	let entwurf = $state<KategorieEintrag[]>([]);
	let versucht = $state(false);
	let neuZaehler = 0;

	let warOffen = false;
	$effect(() => {
		if (offen && !warOffen) {
			entwurf = eintraege.map((e) => ({ ...e }));
			versucht = false;
		}
		warOffen = offen;
	});

	let liste = $state<HTMLOListElement>();
	const zieh = zieher({
		liste: () => entwurf,
		name: 'Kategorie',
		griff: (i) => liste?.querySelector<HTMLElement>(`[data-griff-kat="${i}"]`)
	});

	const artVon = (id?: string) => arten?.find((a) => a.id === id);
	const fehlerVon = (i: number) =>
		kategorieNameFehler(
			entwurf[i].name,
			entwurf.filter((_, j) => j !== i).map((e) => e.name)
		);
	const gesamtFehler = $derived(listeFehler(entwurf));
	/** Entfernte, aber benutzte Einträge (nur ohne `ausblendbar`): ihre Posten wandern. */
	const entfernt = $derived(
		ausblendbar ? [] : eintraege.filter((e) => e.anzahl > 0 && !entwurf.some((x) => x.id === e.id))
	);
	const voll = $derived(entwurf.length >= KATEGORIE_GRENZEN.anzahlMax);

	async function dazu(art?: string) {
		if (voll) return;
		entwurf.push({ id: `neu-${++neuZaehler}`, name: '', art, anzahl: 0 });
		await tick();
		document.getElementById(`${uid}-name-${entwurf.length - 1}`)?.focus();
	}
	function weg(i: number) {
		const e = entwurf[i];
		if (ausblendbar && e.anzahl > 0) e.aus = !e.aus;
		else entwurf.splice(i, 1);
	}
	function menue(i: number) {
		const e = entwurf[i];
		const benutzt = ausblendbar && e.anzahl > 0;
		return [
			...(i > 0
				? [{ text: 'Nach oben', icon: 'arrow-up' as const, aktion: () => zieh.schieben(i, -1) }]
				: []),
			...(i < entwurf.length - 1
				? [{ text: 'Nach unten', icon: 'arrow-down' as const, aktion: () => zieh.schieben(i, 1) }]
				: []),
			benutzt
				? e.aus
					? { text: 'Wieder einblenden', icon: 'eye' as const, aktion: () => weg(i) }
					: { text: 'Ausblenden', icon: 'eye-off' as const, aktion: () => weg(i) }
				: { text: 'Entfernen', icon: 'trash' as const, gefahr: true, aktion: () => weg(i) }
		];
	}

	function pruefen(): boolean {
		versucht = true;
		const erster = entwurf.findIndex((_, i) => fehlerVon(i));
		if (erster >= 0) {
			document.getElementById(`${uid}-name-${erster}`)?.focus();
			return false;
		}
		return !gesamtFehler;
	}
</script>

<Bestaetigung
	bind:offen
	groesse="mittel"
	icon="tag"
	{titel}
	{erklaerung}
	bestaetigenText="Speichern"
	{pruefen}
	onbestaetigen={() => onspeichern(entwurf.map((e) => ({ ...e, name: e.name.trim() })))}
>
	<div class="inhalt">
		<p class="unsichtbar" aria-live="polite">{zieh.ansage}</p>
		<ol class="kategorien" bind:this={liste}>
			{#each entwurf as e, i (e.id)}
				{@const art = artVon(e.art)}
				{@const fehler = versucht || e.name ? fehlerVon(i) : undefined}
				<li
					class:aus={e.aus}
					class:zieht={zieh.gezogen === i}
					style:transform={zieh.gezogen === i && zieh.zugY
						? `translateY(${zieh.zugY}px)`
						: undefined}
					animate:flip={{ duration: zieh.dauer(i) }}
				>
					<div class="zeile">
						<button
							type="button"
							class="griff"
							aria-label="{e.name || 'Neue Kategorie'} verschieben, Stelle {i +
								1} von {entwurf.length}"
							aria-describedby="{uid}-griff"
							data-griff-kat={i}
							onpointerdown={(ev) => zieh.runter(ev, i)}
							onkeydown={(ev) => zieh.taste(ev, i)}
							><Icon name="grip-vertical" groesse={18} /></button
						>
						<label class="unsichtbar" for="{uid}-name-{i}">Name der Kategorie {i + 1}</label>
						<input
							id="{uid}-name-{i}"
							type="text"
							maxlength={KATEGORIE_GRENZEN.nameMax}
							autocomplete="off"
							placeholder="Name der Kategorie"
							aria-invalid={fehler ? 'true' : undefined}
							aria-describedby={fehler ? `${uid}-fehler-${i}` : undefined}
							bind:value={e.name}
						/>
						<span class="infos">
							{#if art}<span class="art" data-art={art.id}
									><Icon name={art.icon} groesse={14} />{art.text}</span
								>{/if}
							{#if e.aus}<span class="marke">ausgeblendet</span>
							{:else if e.anzahl}<span class="anzahl">{zaehlwort(e.anzahl)}</span>{/if}
						</span>
						<MehrMenue bezeichnung={e.name || 'Neue Kategorie'} eintraege={menue(i)} />
					</div>
					{#if fehler}<span class="fehler" id="{uid}-fehler-{i}">{fehler}</span>{/if}
				</li>
			{/each}
		</ol>
		<span class="unsichtbar" id="{uid}-griff">Mit Pfeil hoch und runter verschieben.</span>

		<div class="dazu">
			{#if arten}
				{#each arten as a (a.id)}
					<button type="button" class="dazu-knopf" disabled={voll} onclick={() => dazu(a.id)}
						><Icon name="plus" groesse={16} /> {a.dazu}</button
					>
				{/each}
			{:else}
				<button type="button" class="dazu-knopf" disabled={voll} onclick={() => dazu()}
					><Icon name="plus" groesse={16} /> Kategorie</button
				>
			{/if}
			{#if voll}<span class="leise">Höchstens {KATEGORIE_GRENZEN.anzahlMax} Kategorien.</span>{/if}
		</div>

		{#if entfernt.length && entwurf.length}
			<p class="hinweis">
				<Icon name="circle-info" groesse={16} />
				<span
					>{entfernt.map((e) => `${zaehlwort(e.anzahl)} aus „${e.name}“`).join(', ')}
					{entfernt.reduce((s, e) => s + e.anzahl, 0) === 1 ? 'wandert' : 'wandern'} nach „{entwurf[0]
						.name || 'Neue Kategorie'}“.</span
				>
			</p>
		{/if}
		{#if versucht && gesamtFehler}
			<p class="hinweis warn" role="alert">
				<Icon name="triangle-alert" groesse={16} /><span>{gesamtFehler}</span>
			</p>
		{/if}
	</div>
</Bestaetigung>

<style>
	.inhalt {
		display: grid;
		gap: var(--abstand-3);
		color: var(--text);
	}
	.kategorien {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.kategorien > li {
		position: relative;
		padding: 4px 0;
		background: var(--flaeche);
	}
	.kategorien > li + li {
		border-top: 1px solid var(--farbe-linie);
	}
	.kategorien > li.zieht {
		z-index: 2;
		border-radius: var(--radius-mittel);
		box-shadow: var(--schatten-schwebend);
	}
	.zeile {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.griff {
		display: grid;
		flex: none;
		place-items: center;
		width: 28px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: var(--radius-klein, 8px);
		background: none;
		color: var(--text-leise);
		cursor: grab;
		touch-action: none;
	}
	.griff:hover,
	.griff:focus-visible {
		color: var(--text);
		background: color-mix(in srgb, var(--text) 6%, transparent);
	}
	.griff:focus-visible,
	.dazu-knopf:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 2px;
	}
	input {
		flex: 1;
		min-width: 0;
		min-height: 40px;
		box-sizing: border-box;
		padding: 0 10px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-klein, 8px);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
	input:focus {
		border-color: var(--akzent);
		outline: 2px solid color-mix(in srgb, var(--akzent) 30%, transparent);
	}
	input[aria-invalid='true'] {
		border-color: var(--warnung);
	}
	.aus input {
		color: var(--text-leise);
		text-decoration: line-through;
	}
	.infos {
		display: flex;
		flex: none;
		width: 104px;
		flex-direction: column;
		align-items: flex-end;
		gap: 2px;
		min-width: 0;
	}
	.art {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--text-leise);
	}
	.art[data-art='einnahme'] {
		color: var(--erfolg);
	}
	.anzahl,
	.marke {
		font-size: 0.75rem;
		color: var(--text-leise);
		white-space: nowrap;
	}
	.marke {
		padding: 0 7px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, var(--text) 8%, transparent);
		font-weight: 700;
	}
	.fehler {
		display: block;
		margin: 2px 0 2px 34px;
		font-size: var(--text-mittel);
		font-weight: 700;
		color: var(--warnung);
	}
	.dazu {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.dazu-knopf {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 14px;
		border: 1px dashed color-mix(in srgb, var(--akzent) 60%, var(--farbe-linie));
		border-radius: var(--radius-pille);
		background: none;
		color: var(--akzent);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.dazu-knopf:hover:not(:disabled) {
		background: color-mix(in srgb, var(--akzent) 8%, transparent);
	}
	.dazu-knopf:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
	}
	.hinweis {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		margin: 0;
		font-size: var(--text-mittel);
		color: var(--text-leise);
	}
	.hinweis :global(svg) {
		flex: none;
		margin-top: 2px;
	}
	.hinweis.warn {
		font-weight: 700;
		color: var(--warnung);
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
