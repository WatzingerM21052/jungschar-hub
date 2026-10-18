<script lang="ts">
	import { resolve } from '$app/paths';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import KindMarke from '#lib/components/KindMarke.svelte';
	import { familie, gruppenText } from '#lib/demo/familie.svelte.ts';

	// Testversion: nichts wird gespeichert.
	let push = $state(false);
	let erinnerungen = $state(true);
	let foto = $state({
		fotografieren: false,
		galerie: false,
		pfarrblatt: false,
		website: false,
		social: false,
		vorname: false
	});
</script>

<svelte:head><title>Einstellungen · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Einstellungen" untertitel="Testversion: Änderungen werden nicht gespeichert." />

<div class="raster">
	<section class="karte">
		<h2>Familie</h2>
		<p><strong>{familie.name}</strong></p>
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

	<section class="karte">
		<h2>Benachrichtigungen</h2>
		<Schalter
			id="push"
			label="Push-Nachrichten"
			beschreibung="Nur kurze Hinweise ohne Namen, z. B. „Neue Info in deiner Gruppe“"
			bind:an={push}
		/>
		<Schalter
			id="erinnerung"
			label="Erinnerung am Vortag"
			beschreibung="Für Gruppenstunden und Mini-Dienste"
			bind:an={erinnerungen}
		/>
	</section>

	<section class="karte breit">
		<h2>Fotos von Lena</h2>
		<p class="leise">
			Jede Zustimmung ist freiwillig und jederzeit widerrufbar. Ohne Zustimmung kann Lena trotzdem
			überall mitmachen.
		</p>
		<Schalter id="f1" label="Darf fotografiert werden" bind:an={foto.fotografieren} />
		<Schalter
			id="f2"
			label="Interne Galerie"
			beschreibung="Nur Familien, deren Kinder dabei waren"
			bind:an={foto.galerie}
			gesperrt={!foto.fotografieren}
		/>
		<Schalter
			id="f3"
			label="Pfarrblatt"
			beschreibung="Ohne Namen"
			bind:an={foto.pfarrblatt}
			gesperrt={!foto.fotografieren}
		/>
		<Schalter
			id="f4"
			label="Website der Pfarre"
			beschreibung="Ohne Namen"
			bind:an={foto.website}
			gesperrt={!foto.fotografieren}
		/>
		<Schalter
			id="f5"
			label="Social Media der Pfarre"
			beschreibung="Ohne Namen"
			bind:an={foto.social}
			gesperrt={!foto.fotografieren}
		/>
		<Schalter
			id="f6"
			label="Vorname darf genannt werden"
			bind:an={foto.vorname}
			gesperrt={!foto.fotografieren}
		/>
	</section>

	<section class="karte">
		<h2>Darstellung</h2>
		<ul class="themes">
			<li class="aktiv"><span class="vorschau wald"></span>Wald <small>aktiv</small></li>
			<li><span class="vorschau klar"></span>Klar <small>bald</small></li>
			<li><span class="vorschau kirchenjahr"></span>Kirchenjahr <small>bald</small></li>
		</ul>
	</section>

	<section class="karte">
		<h2>Deine Daten</h2>
		<InfoBox
			>Im Echtbetrieb kannst du hier alle gespeicherten Daten herunterladen oder das Konto löschen.</InfoBox
		>
		<div class="knoepfe">
			<button type="button" disabled>Daten herunterladen</button>
			<button type="button" disabled class="gefahr">Konto löschen</button>
		</div>
	</section>
</div>

<style>
	.raster {
		display: grid;
		gap: 14px;
	}
	@media (min-width: 960px) {
		.raster {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 18px;
			align-items: start;
		}
		.breit {
			grid-row: span 2;
		}
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-karte);
		padding: 20px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	h2 {
		margin: 0 0 4px;
		font-size: 18px;
	}
	p {
		margin: 0;
	}
	.leise {
		color: var(--text-leise);
		font-size: 14px;
		padding-bottom: 6px;
	}
	.kinder {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.kinder a {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: var(--farbe-linie);
		text-underline-offset: 4px;
	}
	.kinder a:hover {
		text-decoration-color: var(--akzent);
	}
	.themes {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.themes li {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px;
		border-radius: 16px;
		border: 1px solid var(--farbe-linie);
		color: var(--text-leise);
	}
	.themes li.aktiv {
		border-color: var(--akzent);
		color: var(--text);
		font-weight: 700;
	}
	small {
		margin-left: auto;
		font-size: 12px;
	}
	.vorschau {
		width: 36px;
		height: 36px;
		border-radius: 12px;
	}
	.wald {
		background: linear-gradient(135deg, #007883 50%, #f1e7d2 50%);
	}
	.klar {
		background: linear-gradient(135deg, #ffffff 50%, #007883 50%);
		border: 1px solid var(--farbe-linie);
	}
	.kirchenjahr {
		background: linear-gradient(135deg, #3e7d4f 50%, #fbfcfc 50%);
		border: 1px solid var(--farbe-linie);
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		padding-top: 4px;
	}
	.knoepfe button {
		min-height: 44px;
		padding: 0 16px;
		border-radius: var(--radius-pille);
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		font: inherit;
		font-weight: 700;
		color: var(--text-leise);
	}
</style>
