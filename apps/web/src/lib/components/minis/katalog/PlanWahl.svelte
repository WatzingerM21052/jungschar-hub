<script lang="ts">
	import { tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { farbStil } from './farben.ts';
	import { ausgabeKurz, type RegalEintrag } from './text.ts';

	/*
	 * Planwahl im Kopfband (User 5.12.): ein Knopf mit dem gewählten Plan, der
	 * eine eigene Liste öffnet (keine datalist). Je eine Wahl für „Aktuell &
	 * kommend“ und eine für das Archiv, nie gemischt (User 5.12.); ab 8 Plänen
	 * mit Suche, nie mehr als 60 Einträge auf einmal („jede Größe passt“).
	 * Tastatur: Pfeile, Pos1/Ende, Enter, Escape.
	 */
	let {
		eintraege,
		gewaehlt,
		onwaehlen,
		text,
		icon = 'book-open',
		listeName
	}: {
		eintraege: readonly RegalEintrag[];
		gewaehlt: string | null;
		onwaehlen: (id: string) => void;
		/** Sichtbare Beschriftung des Knopfs, z. B. der gewählte Plan oder „Archiv“. */
		text: string;
		icon?: 'book-open' | 'history';
		/** Name der Liste für Vorleser, z. B. „Aktuelle Pläne“. */
		listeName: string;
	} = $props();

	const uid = $props.id();
	const SUCHE_AB = 8;
	const HOECHSTENS = 60;

	let offen = $state(false);
	let suche = $state('');
	let aktiv = $state<string | null>(null);
	let knopf = $state<HTMLButtonElement>();
	let liste = $state<HTMLUListElement>();
	let feld = $state<HTMLInputElement>();
	let rahmen = $state<HTMLDivElement>();

	const alle = $derived(eintraege);
	const norm = (t: string) =>
		t
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '')
			.toLowerCase();
	const passt = (e: RegalEintrag) => {
		const w = norm(suche).split(/\s+/).filter(Boolean);
		const text = norm(`${e.titel} ${ausgabeKurz(e.beginn, e.ende)}`);
		return w.every((x) => text.includes(x));
	};
	const passend = $derived(alle.filter(passt));
	const sichtbar = $derived(passend.slice(0, HOECHSTENS));
	const mehr = $derived(passend.length - sichtbar.length);
	const optId = (id: string) => `${uid}-opt-${id}`;

	async function oeffnen() {
		offen = true;
		suche = '';
		aktiv = gewaehlt;
		await tick();
		(feld ?? liste)?.focus();
		document.getElementById(optId(aktiv ?? ''))?.scrollIntoView({ block: 'nearest' });
	}
	function schliessen(fokus = true) {
		offen = false;
		if (fokus) knopf?.focus();
	}
	function waehle(id: string) {
		onwaehlen(id);
		schliessen();
	}
	function taste(ev: KeyboardEvent) {
		const i = sichtbar.findIndex((e) => e.id === aktiv);
		const ziel =
			ev.key === 'ArrowDown'
				? Math.min(i + 1, sichtbar.length - 1)
				: ev.key === 'ArrowUp'
					? Math.max(i - 1, 0)
					: ev.key === 'Home' && !feld
						? 0
						: ev.key === 'End' && !feld
							? sichtbar.length - 1
							: null;
		if (ev.key === 'Escape') {
			ev.preventDefault();
			schliessen();
		} else if (ev.key === 'Enter' && aktiv) {
			ev.preventDefault();
			waehle(aktiv);
		} else if (ziel !== null && sichtbar[ziel]) {
			ev.preventDefault();
			aktiv = sichtbar[ziel].id;
			document.getElementById(optId(aktiv))?.scrollIntoView({ block: 'nearest' });
		}
	}
	// Klick außerhalb schließt, ohne den Fokus zu stehlen.
	$effect(() => {
		if (!offen) return;
		const weg = (ev: PointerEvent) => {
			if (!rahmen?.contains(ev.target as Node)) schliessen(false);
		};
		document.addEventListener('pointerdown', weg);
		return () => document.removeEventListener('pointerdown', weg);
	});
	$effect(() => {
		void suche;
		if (offen && !sichtbar.some((e) => e.id === aktiv)) aktiv = sichtbar[0]?.id ?? null;
	});
</script>

{#snippet optionen(liste: readonly RegalEintrag[])}
	{#if liste.length}
		{#each liste as e (e.id)}
			<li
				id={optId(e.id)}
				role="option"
				class="option"
				class:aktiv={e.id === aktiv}
				aria-selected={e.id === gewaehlt}
				style={farbStil(e.zeit)}
				onclick={() => waehle(e.id)}
				onpointermove={() => (aktiv = e.id)}
				onkeydown={taste}
			>
				<span class="punkt" aria-hidden="true"></span>
				<span class="o-text">
					<span class="o-titel">{e.titel}</span>
					<span class="o-wann">{ausgabeKurz(e.beginn, e.ende)}</span>
				</span>
				{#if e.entwurf}<span class="marke">Entwurf</span>{/if}
				{#if e.id === gewaehlt}<Icon name="check" groesse="1.1em" />{/if}
			</li>
		{/each}
	{/if}
{/snippet}

<div class="planwahl" bind:this={rahmen}>
	<button
		type="button"
		class="knopf"
		bind:this={knopf}
		aria-haspopup="listbox"
		aria-expanded={offen}
		aria-controls="{uid}-liste"
		onclick={() => (offen ? schliessen() : oeffnen())}
	>
		<Icon name={icon} groesse="1.1em" />
		<span class="k-text"><span class="vorlesen">{listeName}: </span>{text}</span>
		<span class="anzahl" aria-label="{alle.length} Pläne">{alle.length}</span>
		<Icon name="chevron-down" groesse="1.1em" />
	</button>
	{#if offen}
		<div class="aufklapp">
			{#if alle.length >= SUCHE_AB}
				<label class="suche">
					<Icon name="search" groesse="1em" />
					<span class="vorlesen">Plan suchen</span>
					<input
						bind:this={feld}
						bind:value={suche}
						type="search"
						placeholder="Plan suchen …"
						role="combobox"
						aria-expanded="true"
						aria-controls="{uid}-liste"
						aria-activedescendant={aktiv ? optId(aktiv) : undefined}
						onkeydown={taste}
					/>
				</label>
			{/if}
			<ul
				id="{uid}-liste"
				role="listbox"
				aria-label={listeName}
				tabindex="-1"
				bind:this={liste}
				aria-activedescendant={!feld && aktiv ? optId(aktiv) : undefined}
				onkeydown={taste}
			>
				{@render optionen(sichtbar)}
				{#if !sichtbar.length}<li role="presentation" class="leer">Kein Plan passt.</li>{/if}
			</ul>
			{#if mehr > 0}
				<p class="mehr">Noch {mehr} weitere. Suche eingrenzen.</p>
			{/if}
		</div>
	{/if}
</div>

<style>
	.planwahl {
		position: relative;
	}
	.knopf {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		max-width: 100%;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid color-mix(in srgb, currentColor 35%, transparent);
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, #000 20%, transparent);
		color: inherit;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}
	.knopf:hover,
	.knopf[aria-expanded='true'] {
		border-color: currentColor;
	}
	.k-text {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.anzahl {
		padding: 0 7px;
		border-radius: var(--radius-pille);
		background: color-mix(in srgb, currentColor 22%, transparent);
		font-size: var(--text-etikett);
	}
	.aufklapp {
		position: absolute;
		right: 0;
		top: calc(100% + 6px);
		z-index: 20;
		width: min(340px, calc(100vw - 48px));
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-2);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		box-shadow: 0 12px 32px rgb(0 0 0 / 0.18);
	}
	.suche {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-pille);
		color: var(--text-leise);
	}
	.suche input {
		flex: 1;
		min-width: 0;
		border: none;
		background: none;
		font: inherit;
		color: var(--text);
		outline: none;
	}
	.suche:focus-within {
		border-color: var(--akzent);
	}
	/* Am Handy steht der Knopf links: die Liste öffnet nach rechts. */
	@media (max-width: 759px) {
		.aufklapp {
			right: auto;
			left: 0;
		}
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		max-height: min(360px, 55vh);
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	ul:focus-visible {
		outline: 3px solid var(--fokus, var(--akzent));
		outline-offset: 2px;
	}
	.option {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 48px;
		padding: 4px var(--abstand-2);
		border-radius: var(--radius-klein, 8px);
		cursor: pointer;
	}
	.option.aktiv {
		background: var(--akzent-hell);
	}
	.option[aria-selected='true'] {
		font-weight: 700;
		color: var(--akzent-dunkel);
	}
	.punkt {
		flex: none;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--l-strich);
		box-shadow: 0 0 0 1px var(--l-rand);
	}
	.o-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.o-titel {
		overflow-wrap: anywhere;
	}
	.o-wann {
		font-size: var(--text-klein);
		font-weight: 500;
		color: var(--text-leise);
	}
	.marke {
		padding: 1px var(--abstand-2);
		border: 1.5px dashed var(--text-leise);
		border-radius: var(--radius-pille);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.leer,
	.mehr {
		margin: 0;
		padding: var(--abstand-2);
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.vorlesen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
