<script lang="ts" module>
	import type { IconName } from '#lib/icons.ts';

	/** Die vier Sammlungen der Ideenkiste, in dieser Reihenfolge (Rituale seit Block D). */
	export const IDEEN_SEITEN = [
		{
			id: 'spiele',
			titel: 'Spiele',
			kurz: 'Einzelne Spiele',
			pfad: '/spiele',
			icon: 'spiele',
			ton: 'var(--erfolg)'
		},
		{
			id: 'gruppenstunden',
			titel: 'Gruppenstunden',
			kurz: 'Fertige Stunden, Basteln',
			pfad: '/gruppenstunden',
			icon: 'notebook-pen',
			ton: 'var(--zweit-text)'
		},
		{
			id: 'spielgeschichten',
			titel: 'Spielgeschichten',
			kurz: 'Rollen, Geländespiele',
			pfad: '/spielgeschichten',
			icon: 'book-open',
			ton: 'var(--akzent)'
		},
		{
			id: 'rituale',
			titel: 'Rituale',
			kurz: 'Einstieg, Abschluss, Impulse',
			pfad: '/rituale',
			icon: 'flame',
			ton: 'var(--warnung-dunkel)'
		}
	] as const satisfies readonly {
		id: string;
		titel: string;
		kurz: string;
		pfad: string;
		icon: IconName;
		ton: string;
	}[];
	export type IdeenSeite = (typeof IDEEN_SEITEN)[number]['id'];
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';

	/*
	 * Umschalter der Ideenkiste (User 13.12.: „Spiele, Spielgeschichte,
	 * Gruppenstunde unter einem Reiter, damit nicht fünf Icons für im Prinzip
	 * dasselbe Thema existieren“). In der Navigation steht nur noch ein Punkt,
	 * oben auf allen drei Seiten diese Reiter, gebaut wie die Reiter der
	 * Rechtsseiten: der offene steht papierhell vor und trägt `aria-current`.
	 */
	let { aktuell }: { aktuell: IdeenSeite } = $props();
</script>

<nav class="reiter" aria-label="Ideenkiste">
	{#each IDEEN_SEITEN as s (s.id)}
		<a
			href={resolve(s.pfad)}
			class="reiter-link"
			style:--ton={s.ton}
			aria-current={s.id === aktuell ? 'page' : undefined}
		>
			<span class="zeichen" aria-hidden="true"><Icon name={s.icon} groesse={17} /></span>
			<span class="text"><strong>{s.titel}</strong><span>{s.kurz}</span></span>
		</a>
	{/each}
</nav>

<style>
	.reiter {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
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
	@media (max-width: 900px) {
		.text span {
			display: none;
		}
	}
	@media (max-width: 639px) {
		.reiter {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 6px;
		}
		.reiter-link {
			min-height: 48px;
			padding: 6px 10px;
		}
		.zeichen {
			width: 28px;
			height: 28px;
		}
		.text strong {
			font-size: 0.85rem;
		}
		/* Der Pfeil würde in der oberen Reihe in den Reiter darunter zeigen. */
		.reiter-link[aria-current='page']::after {
			display: none;
		}
	}
	@media print {
		.reiter {
			display: none;
		}
	}
</style>
