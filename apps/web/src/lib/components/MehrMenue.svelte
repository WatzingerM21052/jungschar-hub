<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { IconName } from '#lib/icons.ts';
	type Eintrag = { text: string; aktion: () => void; gefahr?: boolean; icon?: IconName };
	/** Eine Auswahl im Menü, z. B. „Ansicht“ mit Ausführlich/Kompakt (`menuitemradio`). */
	type Abschnitt = {
		abschnitt: string;
		wahl: { text: string; gewaehlt: boolean; aktion: () => void }[];
	};
	let {
		bezeichnung,
		eintraege,
		abschnitte,
		text,
		icon,
		ausloeserInhalt,
		links = false,
		filter = false,
		haupt = false,
		symbolSchmal = false
	}: {
		bezeichnung: string;
		eintraege: Eintrag[];
		/**
		 * Vorhanden ⇒ echtes Menü (P9c2): `role="menu"` mit Abschnitten als
		 * `group`, Trenner, Pfeiltasten, Pos1/Ende. Ohne bleibt es die bisherige
		 * Liste von Knöpfen.
		 */
		abschnitte?: Abschnitt[];
		/**
		 * P9f2b §0b.2: sichtbarer Text am Auslöser (z. B. „Neu“ mit dem Icon „plus“),
		 * dann ist der Text der Name des Knopfs. Ohne bleibt es das ⋯ mit
		 * „Weitere Aktionen: …“.
		 */
		text?: string;
		icon?: IconName;
		/**
		 * P9f2c (Überblick klickbar): eigener Inhalt des Auslösers, z. B. eine
		 * Namensmarke. Er gibt dem Knopf dann auch den Namen.
		 */
		ausloeserInhalt?: Snippet;
		/** Roter Faden: als Filter (z. B. Sortieren) im Look der Klappwahl statt als Aktions-Pille. */
		filter?: boolean;
		/** Liste links am Auslöser ausrichten (Auslöser am linken Rand). */
		links?: boolean;
		/** E2c: Auslöser mit Text als Hauptknopf (z. B. „Neues Rezept“ mit Auswahl). */
		haupt?: boolean;
		/** Am Handy nur das Symbol, der Name bleibt für Vorleseprogramme (H-FAD-01). */
		symbolSchmal?: boolean;
	} = $props();

	let offen = $state(false);
	let wurzel = $state<HTMLElement>();
	let ausloeser = $state<HTMLButtonElement>();
	let liste = $state<HTMLElement>();
	const uid = $props.id();
	const listeId = `mehr-${uid}`;
	const menue = $derived(!!abschnitte);

	function schliessen() {
		offen = false;
		ausloeser?.focus();
	}
	function waehlen(e: { aktion: () => void }) {
		schliessen();
		e.aktion();
	}

	const punkte = () => Array.from(liste?.querySelectorAll<HTMLElement>('[data-punkt]') ?? []);
	async function umschalten() {
		offen = !offen;
		if (!offen) return;
		await tick();
		// User 13.12.: Weit unten am Handy lag die Liste unter der unteren
		// Leiste. Sie rückt beim Öffnen ins Bild (Abstand über `scroll-margin`).
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		liste?.scrollIntoView?.({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
		if (!menue) return;
		// Menü: Fokus auf die gewählte Auswahl, sonst auf den ersten Punkt.
		const alle = punkte();
		(alle.find((p) => p.getAttribute('aria-checked') === 'true') ?? alle[0])?.focus({
			preventScroll: true
		});
	}
	/**
	 * Menü: Verlässt der Fokus das Menü (Tab, Umschalt+Tab über ⋯ hinaus), geht
	 * es zu. Der Browser bestimmt das Ziel, bevor das Menü verschwindet.
	 */
	function fokusWeg(ev: FocusEvent) {
		if (!menue || !offen) return;
		const ziel = ev.relatedTarget;
		if (ziel instanceof Node && !wurzel?.contains(ziel)) offen = false;
	}
	/** Pfeil hoch/runter, Pos1, Ende (WAI-ARIA Menu Button). */
	function taste(ev: KeyboardEvent) {
		const alle = punkte();
		const jetzt = alle.indexOf(document.activeElement as HTMLElement);
		const n = alle.length;
		const ziel =
			ev.key === 'ArrowDown'
				? (jetzt + 1) % n
				: ev.key === 'ArrowUp'
					? jetzt < 0
						? n - 1
						: (jetzt - 1 + n) % n
					: ev.key === 'Home'
						? 0
						: ev.key === 'End'
							? n - 1
							: -1;
		if (ziel < 0 || n === 0) return;
		ev.preventDefault();
		alle[ziel].focus();
	}
</script>

<svelte:window
	onclick={(ev) => {
		if (offen && wurzel && !wurzel.contains(ev.target as Node)) offen = false;
	}}
	onkeydown={(ev) => {
		if (offen && ev.key === 'Escape') {
			ev.preventDefault();
			schliessen();
		}
	}}
/>

<div class="mehr" bind:this={wurzel} onfocusout={fokusWeg}>
	<button
		bind:this={ausloeser}
		type="button"
		class="ausloeser"
		aria-expanded={offen}
		aria-controls={listeId}
		aria-haspopup={menue ? 'menu' : undefined}
		aria-label={text || ausloeserInhalt ? undefined : `Weitere Aktionen: ${bezeichnung}`}
		class:mit-text={!!text}
		class:filter
		class:haupt
		class:symbol-schmal={symbolSchmal && !!icon}
		class:eigen={!!ausloeserInhalt}
		onclick={umschalten}
		>{#if ausloeserInhalt}{@render ausloeserInhalt()}{:else if text}<span class="pille"
				>{#if icon}<Icon name={icon} groesse={haupt ? 18 : 16} />{/if}<span class="pillen-text"
					>{text}</span
				>{#if haupt}<Icon name="chevron-down" groesse={16} />{/if}</span
			>{:else}<Icon name="ellipsis" groesse={18} />{/if}</button
	>
	{#if offen && abschnitte}
		<ul
			bind:this={liste}
			id={listeId}
			class="liste"
			class:links
			role="menu"
			aria-label="Weitere Aktionen: {bezeichnung}"
			tabindex="-1"
			onkeydown={taste}
		>
			{#each abschnitte as a (a.abschnitt)}
				<li role="none">
					<ul class="gruppe" role="group" aria-label={a.abschnitt}>
						<li role="none"><span class="abschnitt" aria-hidden="true">{a.abschnitt}</span></li>
						{#each a.wahl as w (w.text)}
							<li role="none">
								<button
									type="button"
									role="menuitemradio"
									aria-checked={w.gewaehlt}
									tabindex="-1"
									data-punkt
									onclick={() => waehlen(w)}
									><span class="haken" aria-hidden="true"
										>{#if w.gewaehlt}<Icon name="check" groesse={16} />{/if}</span
									>{w.text}</button
								>
							</li>
						{/each}
					</ul>
				</li>
				<li role="separator" class="trenner"></li>
			{/each}
			{#each eintraege as e (e.text)}
				<li role="none">
					<button
						type="button"
						role="menuitem"
						tabindex="-1"
						data-punkt
						class:gefahr={e.gefahr}
						onclick={() => waehlen(e)}
						><span class="haken" aria-hidden="true"
							>{#if e.icon}<Icon name={e.icon} groesse={16} />{/if}</span
						>{e.text}</button
					>
				</li>
			{/each}
		</ul>
	{:else if offen}
		<ul id={listeId} class="liste" class:links bind:this={liste}>
			{#each eintraege as e (e.text)}
				<li>
					<button type="button" class:gefahr={e.gefahr} onclick={() => waehlen(e)}
						>{#if e.icon}<Icon name={e.icon} groesse={16} />{/if}{e.text}</button
					>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.mehr {
		position: relative;
		display: inline-block;
	}
	.ausloeser {
		width: 44px;
		height: 44px;
		border: none;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--text-leise);
		font-family: inherit;
		font-size: var(--text-h2);
		line-height: 1;
		cursor: pointer;
	}
	/* Mit Text: 44 px Ziel, sichtbar eine schmale Pille mit Rand (Entwurf „+ Neu“). */
	.ausloeser.mit-text {
		width: auto;
		padding: 0;
		background: transparent;
	}
	.pille {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 4px 12px 4px 8px;
		border: 1.5px solid var(--akzent);
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--akzent);
		font-size: var(--text-klein);
		font-weight: 700;
		transition: background-color 0.15s;
	}
	@media (max-width: 479px) {
		.ausloeser.symbol-schmal .pille {
			justify-content: center;
			width: 40px;
			height: 40px;
			box-sizing: border-box;
			padding: 0;
		}
		.symbol-schmal .pillen-text {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
	/* Als Filter wie die Klappwahl daneben: neutraler Rand, 44 px, fett. */
	.ausloeser.filter .pille {
		gap: 8px;
		min-height: 44px;
		box-sizing: border-box;
		padding: 0 12px;
		border: 0;
		box-shadow: inset 0 0 0 1.5px var(--farbe-linie);
		color: var(--text);
		font-size: var(--text-mittel);
	}
	/* E2c: als Hauptknopf (wie Knopf „haupt“), 44 px hoch. */
	.ausloeser.haupt .pille {
		gap: 6px;
		min-height: 44px;
		box-sizing: border-box;
		padding: 0 var(--abstand-3) 0 var(--abstand-4);
		border: 0;
		border-radius: var(--radius-knopf);
		background: var(--akzent);
		color: var(--akzent-text);
		font-size: 1rem;
	}
	.ausloeser.mit-text.haupt[aria-expanded='true'] .pille,
	.ausloeser.mit-text.haupt:hover .pille {
		background: var(--akzent-dunkel);
	}
	.ausloeser.filter .pille > :global(svg) {
		color: var(--text-leise);
	}
	.ausloeser.mit-text[aria-expanded='true'],
	.ausloeser.mit-text:hover {
		background: transparent;
	}
	.ausloeser.mit-text[aria-expanded='true'] .pille,
	.ausloeser.mit-text:hover .pille {
		background: var(--akzent-hell);
	}
	.ausloeser[aria-expanded='true'],
	.ausloeser:hover {
		background: var(--akzent-hell);
		color: var(--text);
	}
	.liste {
		position: absolute;
		right: 0;
		top: calc(100% + 4px);
		z-index: 20;
		min-width: 220px;
		/* Einträge möglichst einzeilig, aber nie breiter als der Bildschirm. */
		width: max-content;
		max-width: min(320px, calc(100vw - 32px));
		margin: 0;
		padding: var(--abstand-1);
		list-style: none;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		box-shadow: var(--schatten-schwebend);
		/* Platz für Kopfleiste und untere Leiste beim Hineinscrollen. */
		scroll-margin: 72px 0 calc(88px + env(safe-area-inset-bottom, 0px));
	}
	.liste.links {
		right: auto;
		left: 0;
	}
	/* Eigener Inhalt (Namensmarke): 44 px hoch, sonst so breit wie der Inhalt. */
	.ausloeser.eigen {
		width: auto;
		min-height: 44px;
		height: auto;
		padding: 2px var(--abstand-2) 2px 2px;
		color: var(--text);
		font-size: inherit;
	}
	.liste:focus {
		outline: none;
	}
	.gruppe {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.abschnitt {
		display: block;
		padding: var(--abstand-1) var(--abstand-3) 2px;
		font-size: var(--text-etikett, 12px);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.trenner {
		height: 1px;
		margin: var(--abstand-1) var(--abstand-2);
		background: var(--farbe-linie);
	}
	.trenner:last-child {
		display: none;
	}
	.liste button {
		width: 100%;
		min-height: 44px;
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		padding: 0 var(--abstand-3);
		border: none;
		border-radius: var(--radius-klein);
		background: transparent;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	/* Platz für den Haken der gewählten Auswahl (nur im Menü mit Abschnitten). */
	.haken {
		display: inline-flex;
		flex: none;
		width: 16px;
		color: var(--akzent);
	}
	.liste button:hover,
	.liste button:focus-visible {
		background: var(--akzent-hell);
	}
	.liste .gefahr {
		color: var(--warnung);
		font-weight: 700;
	}
</style>
