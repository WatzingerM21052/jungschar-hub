<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import { RECHT, RECHT_SEITEN, type RechtSeite } from '#lib/recht.ts';

	/*
	 * Umschalter der Rechtsseiten (Design-Runde 13.12.): drei Aktenreiter, jeder
	 * in der Farbe seiner Seite. Der offene steht vor, ist papierhell und trägt
	 * `aria-current`. So ist immer klar, auf welcher der drei Seiten man ist.
	 */
	let { aktuell }: { aktuell: RechtSeite } = $props();
</script>

<nav class="reiter" aria-label="Rechtliches">
	{#each RECHT_SEITEN as s (s)}
		{@const e = RECHT[s]}
		<a
			href={resolve(e.pfad)}
			class="reiter-link"
			style:--ton="var(--ton-{s})"
			aria-current={s === aktuell ? 'page' : undefined}
		>
			<span class="zeichen" aria-hidden="true"><Icon name={e.icon} groesse={18} /></span>
			<span class="text"
				><strong>{e.titel.replace('Nutzungsbedingungen', 'Nutzungs­bedingungen')}</strong><span
					>{e.kurz}</span
				></span
			>
		</a>
	{/each}
</nav>

<style>
	.reiter {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--abstand-2);
		margin: 0 0 var(--abstand-5);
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
	/* Die offene Seite: papierhell, Ring in ihrer Farbe, Spitze zeigt auf den Inhalt. */
	.reiter-link[aria-current='page'] {
		background: var(--papier);
		color: var(--papier-text);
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
		background: var(--papier);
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
	@media (max-width: 639px) {
		.reiter {
			gap: 6px;
		}
		.reiter-link {
			flex-direction: column;
			justify-content: center;
			gap: 4px;
			padding: 8px 4px;
			text-align: center;
		}
		.text span {
			display: none;
		}
		.text {
			min-width: 0;
			max-width: 100%;
		}
		.text strong {
			display: block;
			font-size: 0.78rem;
			hyphens: manual;
			overflow-wrap: anywhere;
		}
	}
</style>
