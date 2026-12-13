<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { RECHT, type RechtSeite } from '#lib/recht.ts';
	import RechtInhalt from './RechtInhalt.svelte';
	import RechtOffenZahl from './RechtOffenZahl.svelte';
	import RechtOffen from './RechtOffen.svelte';

	/*
	 * Rechtsseiten „Kurz & ausführlich“ (Design-Runde 13.12., überarbeitet nach
	 * Wunsch der Projektleitung: keine Übersicht plus zweite Klappliste). Eine
	 * einzige Liste: jede Zeile sagt in einem Satz, worum es geht, und klappt
	 * den vollen Text auf.
	 */
	let { seite }: { seite: RechtSeite } = $props();
	const e = $derived(RECHT[seite]);

	// Sprung zu einem Abschnitt (aus „Mustertext“ oder per Link) klappt ihn auf.
	function aufklappen() {
		const ziel = document.getElementById(decodeURIComponent(location.hash.slice(1)));
		if (ziel instanceof HTMLDetailsElement) ziel.open = true;
	}
	$effect(() => {
		aufklappen();
		window.addEventListener('hashchange', aufklappen);
		return () => window.removeEventListener('hashchange', aufklappen);
	});
</script>

<div class="kurz">
	<RechtOffen {seite} />
	<div class="liste">
		{#each e.abschnitte as a, i (a.id)}
			<details id={a.id}>
				<summary>
					<span class="nr" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
					<span class="sym" aria-hidden="true"><Icon name={a.icon} groesse={18} /></span>
					<span class="was"
						><strong>{a.titel}<RechtOffenZahl {seite} id={a.id} /></strong><span>{a.kurz}</span
						></span
					>
					<span class="pfeil" aria-hidden="true"><Icon name="chevron-down" groesse={18} /></span>
				</summary>
				<div class="koerper"><RechtInhalt abschnitt={a} /></div>
			</details>
		{/each}
	</div>
</div>

<style>
	.kurz {
		display: grid;
		gap: var(--abstand-4);
		max-width: 860px;
	}
	.liste {
		display: grid;
		border-radius: var(--radius-gross);
		background: var(--papier);
		color: var(--papier-text);
		border-top: 4px solid var(--ton);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 10px 24px -18px rgb(0 0 0 / 0.35);
		overflow: hidden;
	}
	details {
		scroll-margin-top: calc(var(--kopf-hoehe, 64px) + var(--abstand-4));
	}
	details + details {
		border-top: 1px solid var(--farbe-linie);
	}
	details[open] {
		background: color-mix(in srgb, var(--ton) 4%, var(--papier));
	}
	summary {
		display: grid;
		grid-template-columns: 2.2rem 38px minmax(0, 1fr) 32px;
		align-items: center;
		gap: 12px;
		min-height: 64px;
		padding: 10px 16px;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:hover .pfeil {
		background: color-mix(in srgb, var(--ton) 14%, transparent);
	}
	summary:focus-visible {
		outline: 3px solid var(--ton);
		outline-offset: -3px;
	}
	.nr {
		font-family: var(--schrift-anzeige);
		font-size: 1.05rem;
		color: color-mix(in srgb, var(--ton) 70%, var(--text-leise));
		font-variant-numeric: tabular-nums;
	}
	.sym {
		width: 38px;
		height: 38px;
		display: grid;
		place-items: center;
		border-radius: 10px;
		background: color-mix(in srgb, var(--ton) 13%, var(--flaeche));
		color: var(--ton);
	}
	.was {
		display: grid;
		gap: 1px;
		min-width: 0;
	}
	.was strong {
		font-size: 1rem;
		line-height: 1.3;
	}
	.was span {
		font-size: var(--text-klein);
		color: var(--text-leise);
		line-height: 1.4;
	}
	.pfeil {
		width: 32px;
		height: 32px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: var(--text-leise);
	}
	.pfeil :global(svg) {
		transition: rotate 0.15s;
	}
	details[open] .pfeil :global(svg) {
		rotate: 180deg;
	}
	.koerper {
		padding: 0 56px 20px calc(16px + 2.2rem + 12px + 38px + 12px);
	}
	@media (max-width: 639px) {
		summary {
			grid-template-columns: 34px minmax(0, 1fr) 28px;
			padding: 10px 12px;
		}
		.nr {
			display: none;
		}
		.sym {
			width: 34px;
			height: 34px;
		}
		.koerper {
			padding: 0 14px 18px;
		}
	}
</style>
