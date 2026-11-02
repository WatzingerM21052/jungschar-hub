<script lang="ts">
	import { resolve } from '$app/paths';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import KindMarke from '#lib/components/KindMarke.svelte';
	import { familie, gruppenText } from '#lib/demo/familie.svelte.ts';

	// Testversion: nichts wird gespeichert.
	let push = $state(false);
	let erinnerungen = $state(true);
	// Fotos sind seit der Design-Runde D2 an einer Stelle geregelt: im
	// Stammblatt des Kindes. Hier steht nur noch der Weg dorthin.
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

	{#if familie.kinder.length}
		<section class="karte">
			<h2>Fotos</h2>
			<p class="leise">Wo Fotos gezeigt werden dürfen, steht im Stammblatt.</p>
			<ul class="kinder">
				{#each familie.kinder as kind (kind.id)}
					<li>
						<a href="{resolve('/mehr/kinder/[kind]', { kind: kind.id })}#fotos"
							>Fotos von {kind.vorname} im Stammblatt</a
						>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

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
			<Knopf disabled>Daten herunterladen</Knopf>
			<Knopf variante="gefahr" disabled>Konto löschen</Knopf>
		</div>
	</section>
</div>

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
	h2 {
		margin: 0 0 var(--abstand-1);
		font-size: var(--text-h3);
	}
	p {
		margin: 0;
	}
	.leise {
		color: var(--text-leise);
		font-size: 14px;
		padding-bottom: var(--abstand-1);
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
	.themes {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.themes li {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-2);
		border-radius: var(--radius-mittel);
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
		border-radius: var(--radius-klein);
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
		gap: var(--abstand-2);
		padding-top: var(--abstand-1);
	}
</style>
