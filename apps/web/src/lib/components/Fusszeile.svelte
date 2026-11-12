<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { footerLinks, istAktiv, ohneBasis } from '#lib/navigation.ts';

	/*
	 * Footer unter jeder Seite (Rework P4, Spez. §6; Brief §5.4): eine leise,
	 * kompakte Zeile, genau diese fünf Links, kein Kontakt. Er klebt nicht,
	 * sondern steht am Ende des Inhalts; auf kurzen Seiten schiebt ihn der
	 * Rahmen nach unten (`margin-top: auto`). Die Trennpunkte sind nur Deko.
	 * Am Handy trägt das äußere `footer` den Platz für die untere Leiste, nicht
	 * das `nav`, damit dessen Box über der Leiste endet.
	 */
	/** `dunkel`: auf dunklem Grund, z. B. auf der Login-Seite. */
	let { dunkel = false }: { dunkel?: boolean } = $props();

	const pfad = $derived(ohneBasis(page.url.pathname, resolve('/')));
</script>

<footer class="fusszeile" class:dunkel>
	<nav aria-label="Rechtliches und Hilfe">
		<ul>
			{#each footerLinks as l, i (l.id)}
				<li>
					{#if i > 0}<span class="punkt" aria-hidden="true">·</span>{/if}
					<a
						href={resolve(l.pfad as '/')}
						aria-current={istAktiv(l.pfad, pfad) ? 'page' : undefined}>{l.label}</a
					>
				</li>
			{/each}
		</ul>
	</nav>
</footer>

<style>
	/* Abstände setzt der umgebende Rahmen (AppRahmen, Login, schlanker Rahmen). */
	.fusszeile {
		margin-top: auto;
		max-width: 1180px;
		box-sizing: border-box;
	}
	nav {
		border-top: 1px solid var(--farbe-linie);
		padding: var(--abstand-1) 0;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		/* Bei schmaler Breite umbrechen statt quetschen. */
		row-gap: 0;
	}
	li {
		display: flex;
		align-items: center;
	}
	.punkt {
		color: var(--text-leise);
		font-size: var(--text-klein);
		padding: 0 2px;
	}
	/* Schmal bricht die Zeile um; ein Punkt am Zeilenanfang sähe verirrt aus.
	   Das Padding der Links trennt dann genug. */
	@media (max-width: 599px) {
		.punkt {
			display: none;
		}
		/* Jede Zeile beginnt bündig links, der Abstand steht rechts. */
		li a {
			padding: 0 var(--abstand-3) 0 0;
		}
	}
	/* Sichtbar kompakt, die Trefferfläche ist trotzdem 44 px hoch (Padding statt Schrift). */
	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		/* Kurze Wörter wie „Hilfe“ bleiben mindestens 44 px breit antippbar. */
		min-width: 44px;
		padding: 0 var(--abstand-2);
		border-radius: var(--radius-knopf);
		color: var(--text-leise);
		font-size: var(--text-klein);
		text-decoration: none;
	}
	li:first-child a {
		padding-left: 0;
	}
	a:hover {
		color: var(--text);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	a:focus-visible {
		outline: 2px solid var(--akzent);
		outline-offset: 0;
	}
	a[aria-current='page'] {
		color: var(--text);
		font-weight: 700;
	}
	.dunkel nav {
		border-top-color: rgba(255, 255, 255, 0.18);
	}
	.dunkel .punkt,
	.dunkel a {
		color: var(--navigation-leise);
	}
	.dunkel a:hover,
	.dunkel a[aria-current='page'] {
		color: var(--navigation-text);
	}
	.dunkel a:focus-visible {
		outline-color: var(--akzent-text);
	}
</style>
