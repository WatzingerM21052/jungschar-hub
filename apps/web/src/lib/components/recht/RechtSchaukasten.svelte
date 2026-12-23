<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import { RECHT, RECHT_SEITEN, type RechtSeite } from '#lib/recht.ts';
	import RechtInhalt from './RechtInhalt.svelte';
	import RechtOffenZahl from './RechtOffenZahl.svelte';
	import RechtOffen from './RechtOffen.svelte';

	/*
	 * Rechtsseiten „Schaukasten“ (Design-Runde 13.12.): der Glaskasten vor der
	 * Kirche. Oben hängen die drei Aushänge hinter Glas, der offene ist mit
	 * vier Reißnägeln vorne angeheftet und trägt „Hier bist du“. Darunter liegt
	 * der Text der Seite als ruhiger Lesebogen.
	 */
	let { seite }: { seite: RechtSeite } = $props();
	const e = $derived(RECHT[seite]);
</script>

<div class="kasten">
	<div class="giebel" aria-hidden="true"><span>Aushang · Rechtliches</span></div>
	<nav class="vitrine" aria-label="Rechtliches">
		{#each RECHT_SEITEN as s (s)}
			{@const r = RECHT[s]}
			<a
				href={resolve(r.pfad)}
				class="aushang"
				style:--ton="var(--ton-{s})"
				aria-current={s === seite ? 'page' : undefined}
			>
				<span class="kopfband"><Icon name={r.icon} groesse={18} /></span>
				<strong>{r.titel}</strong>
				<span class="kurz">{r.kurz}</span>
				<span class="lesen">
					{#if s === seite}Hier bist du{:else}Lesen <Icon name="chevron-right" groesse={16} />{/if}
				</span>
			</a>
		{/each}
	</nav>
	<div class="sockel" aria-hidden="true"></div>
</div>

<article class="lesebogen" aria-label="{e.titel}, Text">
	<header class="bogen-kopf">
		<span class="zeichen" aria-hidden="true"><Icon name={e.icon} groesse={24} /></span>
		<span class="bogen-titel">{e.titel}</span>
	</header>
	<RechtOffen {seite} />
	{#each e.abschnitte as a (a.id)}
		<section class="abschnitt" id={a.id} aria-labelledby="{a.id}-titel">
			<h2 id="{a.id}-titel">{a.titel}<RechtOffenZahl {seite} id={a.id} /></h2>
			<RechtInhalt abschnitt={a} />
		</section>
	{/each}
</article>

<style>
	/* Der Kasten: Holzrahmen mit Giebeldach, dahinter Kork, davor Glas. */
	.kasten {
		--holz: #8a5f34;
		--holz-hell: #b07d48;
		--kork: #c9a571;
		margin-bottom: var(--abstand-5);
		filter: drop-shadow(0 14px 18px rgb(30 20 5 / 0.28));
	}
	:global(:root[data-modus='dunkel']) .kasten {
		--holz: #4b331b;
		--holz-hell: #6a4a2a;
		--kork: #5c4630;
	}
	.giebel {
		height: 46px;
		margin: 0 -10px;
		display: grid;
		place-items: end center;
		padding-bottom: 6px;
		background: linear-gradient(var(--holz-hell), var(--holz));
		clip-path: polygon(0 100%, 6% 0, 94% 0, 100% 100%);
	}
	.giebel span {
		font-family: var(--schrift-anzeige);
		font-size: 1.05rem;
		color: #fbefd6;
		letter-spacing: 0.02em;
	}
	.vitrine {
		position: relative;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--abstand-4);
		padding: 26px 22px 24px;
		border: 12px solid var(--holz);
		border-top-width: 10px;
		background:
			radial-gradient(circle at 30% 30%, rgb(0 0 0 / 0.07) 1px, transparent 1.6px) 0 0 / 7px 7px,
			radial-gradient(circle at 70% 60%, rgb(255 255 255 / 0.06) 1px, transparent 1.8px) 0 0 / 11px
				11px,
			var(--kork);
		box-shadow: inset 0 0 18px rgb(0 0 0 / 0.35);
	}
	/* Glas mit Spiegelung, liegt über allem außer dem angehefteten Aushang. */
	.vitrine::after {
		content: '';
		position: absolute;
		inset: 0;
		background:
			linear-gradient(115deg, transparent 28%, rgb(255 255 255 / 0.28) 34%, transparent 42%),
			linear-gradient(115deg, transparent 52%, rgb(255 255 255 / 0.12) 55%, transparent 58%),
			rgb(210 230 235 / 0.16);
		pointer-events: none;
	}
	.sockel {
		height: 14px;
		margin: 0 -6px;
		background: linear-gradient(var(--holz), color-mix(in srgb, var(--holz) 70%, #000));
		border-radius: 0 0 4px 4px;
	}
	.aushang {
		position: relative;
		display: grid;
		align-content: start;
		gap: 6px;
		padding: 0 16px 16px;
		background: var(--papier);
		color: var(--papier-text);
		text-decoration: none;
		box-shadow: 2px 4px 6px rgb(0 0 0 / 0.3);
		rotate: -0.6deg;
	}
	.aushang:nth-child(2) {
		rotate: 0.8deg;
	}
	.aushang:nth-child(3) {
		rotate: -0.3deg;
	}
	/* Reißnagel oben; der offene Aushang hat vier und liegt vor dem Glas. */
	.aushang::before {
		content: '';
		position: absolute;
		top: 6px;
		left: 50%;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 35%, #f6d36b, #a17a1c);
		box-shadow: 1px 2px 2px rgb(0 0 0 / 0.35);
		z-index: 1;
	}
	.aushang[aria-current='page'] {
		z-index: 1;
		rotate: 0deg;
		outline: 3px solid var(--ton);
		outline-offset: -3px;
		box-shadow: 3px 8px 12px rgb(0 0 0 / 0.35);
	}
	.aushang:not([aria-current='page']):hover .lesen {
		text-decoration: underline;
	}
	.aushang:focus-visible {
		outline: 3px solid var(--farbe-gelb);
		outline-offset: 2px;
	}
	.kopfband {
		margin: 0 -16px 6px;
		height: 38px;
		display: grid;
		place-items: center;
		padding-top: 10px;
		background: var(--ton);
		color: var(--papier);
	}
	strong {
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: 1.2rem;
		line-height: 1.2;
	}
	.kurz {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.lesen {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		margin-top: 4px;
		font-size: var(--text-klein);
		font-weight: 700;
		color: var(--ton);
	}
	.aushang[aria-current='page'] .lesen {
		justify-self: start;
		padding: 1px 10px;
		border-radius: var(--radius-pille);
		background: var(--ton);
		color: var(--papier);
	}

	/* Der Lesebogen: schlicht, gut lesbar, oben ein Band in der Farbe der Seite. */
	.lesebogen {
		max-width: 76ch;
		display: grid;
		gap: var(--abstand-4);
		padding: 0 30px 28px;
		background: var(--papier);
		color: var(--papier-text);
		border-radius: 4px;
		box-shadow:
			0 1px 2px rgb(0 0 0 / 0.1),
			0 16px 28px -18px rgb(0 0 0 / 0.35);
		overflow: hidden;
	}
	.bogen-kopf {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		margin: 0 -30px;
		padding: 14px 30px;
		background: color-mix(in srgb, var(--ton) 14%, var(--papier));
		border-bottom: 3px solid var(--ton);
	}
	.zeichen {
		width: 40px;
		height: 40px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--ton);
		color: var(--papier);
	}
	.bogen-titel {
		font-family: var(--schrift-anzeige);
		font-size: 1.4rem;
	}
	.abschnitt {
		display: grid;
		gap: var(--abstand-2);
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	h2 {
		margin: 0;
		font-size: 1.1rem;
	}
	@media (max-width: 719px) {
		.vitrine {
			grid-template-columns: minmax(0, 1fr);
			gap: var(--abstand-3);
			padding: 18px 14px;
			border-width: 8px;
		}
		.aushang {
			grid-template-columns: auto minmax(0, 1fr) auto;
			align-items: center;
			gap: 4px 12px;
			padding: 12px 14px 12px 0;
		}
		.kopfband {
			grid-row: 1 / 3;
			margin: -12px 0;
			width: 44px;
			height: auto;
			align-self: stretch;
			padding: 0;
		}
		.aushang::before {
			left: auto;
			right: 10px;
			top: 4px;
		}
		strong {
			grid-column: 2;
			font-size: 1.05rem;
			hyphens: auto;
			min-width: 0;
		}
		.kurz {
			grid-column: 2;
		}
		.lesen {
			grid-column: 3;
			grid-row: 1 / 3;
			margin: 0;
		}
		.lesebogen {
			padding: 0 18px 20px;
		}
		.bogen-kopf {
			margin: 0 -18px;
			padding: 12px 18px;
		}
	}
</style>
