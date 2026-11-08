<script lang="ts">
	import { resolve } from '$app/paths';
	import KindMarke from '#lib/components/KindMarke.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import UebersichtKarten from '#lib/components/UebersichtKarten.svelte';
	import { eigeneGruppen, ich, sichtbareGruppen } from '#lib/demo/auswahl.svelte.ts';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import { familie, gruppenText } from '#lib/demo/familie.svelte.ts';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { pcKategorien, type MenueEintrag } from '#lib/navigation.ts';
	import { leitungsWerkzeuge } from '#lib/verwaltung/rechte.ts';

	/*
	 * Profil (Rework P4, Spez. §5): wer man ist, in welchen Gruppen, und die
	 * eigenen Bereiche. Keine doppelte Datenanzeige: Nur Namen und Gruppen, die
	 * Stammblätter werden verlinkt. Die Karte „Familie“ kommt von /einstellungen.
	 * Die Bereiche stammen aus `pcKategorien`, nichts wird doppelt gepflegt.
	 */
	const konto = $derived(konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)]);
	// Nach Hauptrolle und Konto, nie nach der wirkenden Rolle (#79), wie die Navigation.
	const rolle = $derived(navRolle());
	const sicht = $derived(kontoSicht());
	const leitung = $derived(rolle === 'leitung' && sicht.leitung);
	const bloecke = $derived(
		pcKategorien(
			rolle,
			rolle === 'leitung' && !!sicht.elternKonto,
			leitung ? leitungsWerkzeuge(ich()) : []
		)
	);
	const eintraegeVon = (id: 'bereich' | 'organisation') =>
		bloecke.flatMap((b) => (b.art === 'kategorie' && b.id === id ? b.eintraege : []));

	/** Leitungsraum, Meine Kinder bzw. Meine Daten, dann die Leitungswerkzeuge. */
	const bereiche = $derived<MenueEintrag[]>([
		...bloecke.flatMap((b) =>
			b.art === 'punkt' && b.eintrag.id === 'leitung'
				? [{ ...b.eintrag, hinweis: 'Überblick über deine Gruppen' }]
				: []
		),
		...eintraegeVon('bereich').filter((e) => e.id === 'kinder' || e.id === 'daten'),
		...eintraegeVon('organisation')
	]);

	// Leitung: die eigenen Gruppen; Verantwortliche ohne eigene Gruppe sehen alle.
	const gruppen = $derived.by(() => {
		if (!leitung) return '';
		const eigene = eigeneGruppen();
		if (eigene.length) return eigene.map((g) => g.name).join(', ');
		const alle = sichtbareGruppen();
		return alle.length ? `alle: ${alle.map((g) => g.name).join(', ')}` : 'keine eigene Gruppe';
	});
	// Jugendliche und Mitglieder ab 18 sind selbst das „Kind“ ihres Kontos.
	const selbst = $derived(rolle === 'jugend' ? familie.kinder[0] : undefined);
	const familienName = $derived(sicht.elternKonto?.name ?? familie.name);
	const mitFamilie = $derived(rolle !== 'jugend' && familie.kinder.length > 0);
</script>

<svelte:head><title>Profil · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Profil" untertitel="Wer du im Jungschar-Hub bist und wo du zu Hause bist." />

<div class="raster">
	<section class="karte person" aria-labelledby="profil-person">
		<span class="kreis" style="--farbe: {konto.farbe}" aria-hidden="true">{konto.initialen}</span>
		<div class="wer">
			<h2 id="profil-person">{konto.name}</h2>
			<dl>
				<div>
					<dt>Kontoart</dt>
					<dd>{konto.titel}</dd>
				</div>
				{#if leitung}
					<div>
						<dt>Gruppen</dt>
						<dd>{gruppen}</dd>
					</div>
				{:else if selbst}
					<div>
						<dt>Gruppe</dt>
						<dd>{gruppenText(selbst)}</dd>
					</div>
				{/if}
				<div>
					<dt>E-Mail</dt>
					<dd>{konto.email}</dd>
				</div>
			</dl>
		</div>
	</section>

	{#if mitFamilie}
		<section class="karte" aria-labelledby="profil-familie">
			<h2 id="profil-familie">Familie</h2>
			<p><strong>{familienName}</strong></p>
			<ul class="kinder">
				{#each familie.kinder as kind (kind.id)}
					<li>
						<a href={resolve('/mehr/kinder/[kind]', { kind: kind.id })}
							><KindMarke {kind} groesse={30} /> {kind.vorname} · {gruppenText(kind)}</a
						>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

{#if bereiche.length}
	<section class="bereiche" aria-labelledby="profil-bereiche">
		<h2 id="profil-bereiche">Deine Bereiche</h2>
		<UebersichtKarten eintraege={bereiche} />
	</section>
{/if}

<style>
	.raster {
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 960px) {
		.raster {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: var(--abstand-4);
			align-items: start;
		}
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.person {
		flex-direction: row;
		align-items: flex-start;
		gap: var(--abstand-4);
	}
	.kreis {
		width: 64px;
		height: 64px;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--farbe);
		color: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 22px;
		font-weight: 700;
	}
	.wer {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	h2 {
		margin: 0;
		font-size: var(--text-h3);
	}
	dl {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
	}
	dt {
		font-size: var(--text-etikett);
		font-weight: 700;
		color: var(--text-leise);
	}
	dd {
		margin: 0;
		overflow-wrap: anywhere;
	}
	p {
		margin: 0;
	}
	.kinder {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.kinder a {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: var(--farbe-linie);
		text-underline-offset: 4px;
	}
	.kinder a:hover {
		text-decoration-color: var(--akzent);
	}
	.bereiche {
		margin-top: var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
</style>
