<script lang="ts" module>
	import type { IconName } from '#lib/icons.ts';

	export type Reiter = {
		id: string;
		titel: string;
		kurz: string;
		pfad: string;
		icon: IconName;
		ton: string;
	};
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';

	/*
	 * Reiter über mehreren Seiten eines Menüpunkts (Ideenkiste seit 13.12.,
	 * „Anmeldungen & Küche“ seit E2b): der offene steht papierhell vor und
	 * trägt `aria-current`. Echte Links, damit jede Seite ihre Adresse hat.
	 */
	let {
		seiten,
		aktuell,
		bezeichnung
	}: { seiten: readonly Reiter[]; aktuell: string; bezeichnung: string } = $props();
</script>

<nav
	class={['reiter', { zwei: seiten.length === 2 }]}
	aria-label={bezeichnung}
	style:--anzahl={seiten.length}
>
	{#each seiten as s (s.id)}
		<a
			href={resolve(s.pfad as '/')}
			class="reiter-link"
			style:--ton={s.ton}
			aria-current={s.id === aktuell ? 'page' : undefined}
		>
			<span class="zeichen" aria-hidden="true"><Icon name={s.icon} groesse={18} /></span>
			<span class="text"><strong>{s.titel}</strong><span>{s.kurz}</span></span>
		</a>
	{/each}
</nav>

<style>
	.reiter {
		display: grid;
		grid-template-columns: repeat(var(--anzahl), minmax(0, 1fr));
		gap: var(--abstand-2);
		max-width: 1360px;
		margin: var(--abstand-2) auto var(--abstand-4);
	}
	.reiter-link {
		position: relative;
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 56px;
		padding: 8px 14px;
		border-radius: var(--radius-mittel);
		background: color-mix(in srgb, var(--ton) 9%, var(--flaeche));
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ton) 25%, transparent);
		color: var(--text);
		text-decoration: none;
		transition:
			background-color 0.15s,
			box-shadow 0.15s;
	}
	.reiter-link:hover {
		background: color-mix(in srgb, var(--ton) 16%, var(--flaeche));
	}
	.reiter-link:focus-visible {
		outline: 3px solid var(--ton);
		outline-offset: 2px;
	}
	.reiter-link[aria-current='page'] {
		background: var(--flaeche);
		box-shadow:
			inset 0 0 0 2px var(--ton),
			0 6px 14px -8px rgb(0 0 0 / 0.35);
	}
	.reiter-link[aria-current='page']::after {
		content: '';
		position: absolute;
		left: 50%;
		bottom: -9px;
		width: 16px;
		height: 16px;
		margin-left: -8px;
		background: var(--flaeche);
		border-right: 2px solid var(--ton);
		border-bottom: 2px solid var(--ton);
		rotate: 45deg;
	}
	.zeichen {
		width: 34px;
		height: 34px;
		flex: none;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--ton);
		color: var(--flaeche);
	}
	.reiter-link:not([aria-current='page']) .zeichen {
		background: color-mix(in srgb, var(--ton) 20%, var(--flaeche));
		color: var(--ton);
	}
	.text {
		display: grid;
		line-height: 1.2;
		min-width: 0;
	}
	.text strong {
		font-size: 0.95rem;
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	/* Block D: vier Reiter; am Handy 2 × 2, sonst wird „Spielgeschichten“ zerhackt. */
	/* Mit nur zwei Reitern stehen sie am Handy nebeneinander, der Pfeil bleibt. */
	@media (max-width: 900px) {
		.text span {
			display: none;
		}
	}
	@media (max-width: 639px) {
		.reiter {
			grid-template-columns: repeat(min(2, var(--anzahl)), minmax(0, 1fr));
			gap: 6px;
		}
		.reiter-link {
			min-height: 48px;
			padding: 6px 10px;
		}
		/* Bei ungerader Zahl füllt der letzte die Reihe. */
		.reiter-link:last-child:nth-child(odd) {
			grid-column: 1 / -1;
			justify-content: center;
		}
		.zeichen {
			width: 28px;
			height: 28px;
		}
		.text strong {
			font-size: 0.85rem;
		}
		/* Ganz schmal zählt das Wort mehr als das Zeichen (H-LAY-01). */
		@media (max-width: 379px) {
			.reiter-link {
				gap: 6px;
				padding-inline: 8px;
			}
			.zeichen {
				width: 24px;
				height: 24px;
			}
		}
		@media (max-width: 345px) {
			.zeichen {
				display: none;
			}
			.reiter-link {
				justify-content: center;
			}
		}
		/* Bei großer Schrift ebenso. */
		:global(:root[data-schrift]) .zeichen {
			display: none;
		}
		.text strong {
			hyphens: auto;
			overflow-wrap: anywhere;
		}
		/* Der Pfeil würde in der oberen Reihe in den Reiter darunter zeigen. */
		.reiter:not(.zwei) .reiter-link[aria-current='page']::after {
			display: none;
		}
	}
	@media print {
		.reiter {
			display: none;
		}
	}
</style>
