<script lang="ts">
	import InfoBox from '#lib/components/InfoBox.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Konto & Sicherheit (Rework P4, Spez. §5; E3, E4): E-Mail, Passwort,
	 * Anmeldung und „Deine Daten“ (von /einstellungen hierher). In der
	 * Testversion lässt sich nichts ändern, alle Knöpfe sind deaktiviert.
	 * Für die Leitung ist der zweite Faktor Pflicht (E3), maßgeblich ist die
	 * Hauptrolle des Kontos.
	 */
	const konto = $derived(konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)]);
	const leitung = $derived(konto.rolle === 'leitung');
</script>

<svelte:head><title>Konto & Sicherheit · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Konto & Sicherheit" untertitel="E-Mail, Passwort, Anmeldung und deine Daten." />

<InfoBox
	>In der Testversion lässt sich hier nichts ändern. Mit dem Echtbetrieb verwaltest du hier deine
	Adresse, dein Passwort und die Anmeldung selbst.</InfoBox
>

<div class="raster">
	<section class="karte" aria-labelledby="konto-email">
		<h2 id="konto-email">E-Mail-Adresse</h2>
		<p class="wert">{konto.email}</p>
		<p class="leise">Die Adresse, die zu deinem Konto gehört.</p>
		<div class="knoepfe"><Knopf disabled>E-Mail ändern</Knopf></div>
	</section>

	<section class="karte" aria-labelledby="konto-passwort">
		<h2 id="konto-passwort">Passwort</h2>
		<p class="leise">Jedes Konto hat ein Passwort. Vor heiklen Aktionen fragt die App danach.</p>
		<div class="knoepfe"><Knopf disabled>Passwort ändern</Knopf></div>
	</section>

	<section class="karte" aria-labelledby="konto-anmeldung">
		<h2 id="konto-anmeldung">Anmeldung</h2>
		<ul class="arten">
			<li>
				<strong>Passkey <span class="marke">empfohlen</span></strong>
				<span class="leise"
					>Anmelden mit Fingerabdruck, Gesicht oder Geräte-PIN, ohne Passwort.</span
				>
			</li>
			<li>
				<strong>Zweiter Faktor</strong>
				<span class="leise">Zusätzlich zum Passwort ein zweiter Nachweis beim Einloggen.</span>
			</li>
		</ul>
		{#if leitung}
			<p class="pflicht">
				Für die Leitung Pflicht. Ein Passkey zählt als zweiter Faktor, ein Gerät bleibt 30 Tage
				gemerkt.
			</p>
		{/if}
		<div class="knoepfe">
			<Knopf disabled>Passkey einrichten</Knopf>
			<Knopf disabled>Zweiten Faktor einrichten</Knopf>
		</div>
	</section>

	<section class="karte" aria-labelledby="konto-daten">
		<h2 id="konto-daten">Deine Daten</h2>
		<p class="leise">
			Im Echtbetrieb kannst du hier alle gespeicherten Daten herunterladen oder das Konto löschen.
		</p>
		<div class="knoepfe">
			<Knopf disabled>Daten herunterladen</Knopf>
			<Knopf variante="gefahr" disabled>Konto löschen</Knopf>
		</div>
	</section>
</div>

<style>
	.raster {
		margin-top: var(--abstand-4);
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
	.wert {
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
		font-size: 14px;
	}
	.arten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
	}
	.arten li {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.marke {
		margin-left: var(--abstand-1);
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.pflicht {
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
		font-size: 14px;
		font-weight: 600;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
		padding-top: var(--abstand-1);
	}
</style>
