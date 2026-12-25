<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import InfoBox from '#lib/components/InfoBox.svelte';
	import GesperrtKnopf from '#lib/components/GesperrtKnopf.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import ProfilSeitenWege from '#lib/components/ProfilSeitenWege.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import EmailAendern from '#lib/components/konto/EmailAendern.svelte';
	import KontoRollen from '#lib/components/konto/KontoRollen.svelte';
	import Geraete from '#lib/components/konto/Geraete.svelte';
	import PasswortAendern from '#lib/components/konto/PasswortAendern.svelte';
	import Passkeys from '#lib/components/konto/Passkeys.svelte';
	import TestkontoEmail from '#lib/components/konto/TestkontoEmail.svelte';
	import ZweiterFaktor from '#lib/components/konto/ZweiterFaktor.svelte';
	import { geraet as dieses } from '#lib/testraum/art.ts';
	import { server } from '#lib/testraum/abgleich.svelte.ts';
	import { kontoStand } from '#lib/testraum/kontoStand.svelte.ts';
	import { ansichtVon, konten } from '#lib/demo/konten.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';

	/*
	 * Konto & Sicherheit (Rework P13, Brief §15; E3, E4, E10): vier Abschnitte in
	 * fester Reihenfolge: Kontodaten, Passwort, Anmeldemethoden, Gefahrenbereich.
	 * Links steht, worum es geht, rechts die Karte dazu. In der Testversion
	 * lässt sich nichts ändern (außer Passwort, Passkeys, zweitem Faktor und Geräten, wenn man mit
	 * einem Konto eingeloggt ist, Entscheidungen 0008 und 0009); „E-Mail ändern“ zeigt als Attrappe den
	 * Ablauf mit der Rückfrage „Stimmt diese Adresse?“ (E4). Für die Leitung
	 * ist der zweite Faktor Pflicht (E3), maßgeblich ist die Hauptrolle.
	 */
	const konto = $derived(konten[ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)]);
	const leitung = $derived(konto.rolle === 'leitung');
	const hinweis = $derived(
		server.konto
			? `Echt sind schon „Dein Konto“, Passwort ändern, Passkeys, zweiter Faktor und deine Geräte: Sie gelten für ${server.konto}. Alles andere zeigt die Testperson und kommt mit dem Echtbetrieb.`
			: 'In der Testversion lässt sich hier nichts ändern. Mit dem Echtbetrieb verwaltest du hier deine Adresse, dein Passwort und die Anmeldung selbst.'
	);
	let emailOffen = $state(false);
	let geraete = $state<ReturnType<typeof Geraete>>();
</script>

<svelte:head><title>Konto & Sicherheit · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Konto & Sicherheit" untertitel="E-Mail, Passwort, Anmeldung und deine Daten." />
{#if !dieses.echt}
	<ProfilSeitenWege aktuell="konto" />

	<div class="hinweis">
		<InfoBox>{hinweis}</InfoBox>
	</div>
{/if}

<div class="abschnitte">
	{#if server.konto}
		<section class="abschnitt" aria-labelledby="konto-rollen">
			<div class="worum">
				<span class="medaillon" aria-hidden="true"><Icon name="user-check" groesse={24} /></span>
				<h2 id="konto-rollen">Dein Konto</h2>
				<p>Womit du eingeloggt bist und was du damit darfst.</p>
			</div>
			<div class="karte">
				<div class="zeile"><KontoRollen /></div>
				{#if kontoStand.wert?.testkonto}
					<div class="zeile">
						<TestkontoEmail email={server.konto} fertig={() => void geraete?.laden()} />
					</div>
				{/if}
			</div>
		</section>
	{/if}
	{#if !dieses.echt}
		<section class="abschnitt" aria-labelledby="konto-daten">
			<div class="worum">
				<span class="medaillon" aria-hidden="true"><Icon name="id-card" groesse={24} /></span>
				<h2 id="konto-daten">Kontodaten</h2>
				<p>Wie du im Jungschar-Hub heißt und wohin Nachrichten gehen.</p>
			</div>
			<div class="karte">
				<div class="zeile">
					<span class="kreis" style="--farbe: {konto.farbe}" aria-hidden="true"
						>{konto.initialen}</span
					>
					<div class="inhalt">
						<span class="etikett">Profilbild</span>
						<span class="leise">Im Moment deine Initialen.</span>
					</div>
					<GesperrtKnopf>Bild ändern</GesperrtKnopf>
				</div>
				<div class="zeile">
					<div class="inhalt">
						<span class="etikett">Name</span>
						<span class="wert">{konto.name}</span>
					</div>
					<GesperrtKnopf>Name ändern</GesperrtKnopf>
				</div>
				<div class="zeile">
					<div class="inhalt">
						<span class="etikett">E-Mail-Adresse</span>
						<span class="wert">{konto.email}</span>
					</div>
					<Knopf onclick={() => (emailOffen = true)}>E-Mail ändern</Knopf>
				</div>
			</div>
		</section>
	{/if}

	<section class="abschnitt" aria-labelledby="konto-passwort">
		<div class="worum">
			<span class="medaillon" aria-hidden="true"><Icon name="lock" groesse={24} /></span>
			<h2 id="konto-passwort">Passwort</h2>
			<p>Jedes Konto hat ein Passwort. Vor heiklen Aktionen fragt die App danach.</p>
		</div>
		<div class="karte">
			<div class="zeile">
				{#if server.konto}
					<PasswortAendern email={server.konto} fertig={() => void geraete?.laden()} />
				{:else}
					<div class="inhalt">
						<span class="etikett">Passwort ändern</span>
						<span class="leise"
							>Du gibst das aktuelle Passwort ein und zweimal das neue. Danach bekommst du eine
							Nachricht, dass es geändert wurde.</span
						>
					</div>
					<GesperrtKnopf>Passwort ändern</GesperrtKnopf>
				{/if}
			</div>
			<div class="zeile">
				<div class="inhalt">
					<span class="etikett">Passwort vergessen?</span>
					<span class="leise"
						>{server.konto
							? 'Vergib oben mit deinem Passkey ein neues. Ohne Passkey schickt dir der Admin eurer Jungschar einen Link.'
							: 'Mit einem Passkey vergibst du selbst ein neues. Sonst schickt dir der Admin einen Link.'}</span
					>
				</div>
			</div>
		</div>
	</section>

	<section class="abschnitt" aria-labelledby="konto-anmeldung">
		<div class="worum">
			<span class="medaillon" aria-hidden="true"><Icon name="shield-check" groesse={24} /></span>
			<h2 id="konto-anmeldung">Anmeldemethoden</h2>
			<p>Wie du dich einloggst und auf welchen Geräten du gerade eingeloggt bist.</p>
		</div>
		<div class="karte">
			<div class="zeile">
				{#if server.konto}
					<Passkeys email={server.konto} />
				{:else}
					<div class="inhalt">
						<span class="etikett">Passkey <span class="marke">empfohlen</span></span>
						<span class="leise"
							>Einloggen mit Fingerabdruck, Gesicht, PIN oder Muster, ohne Passwort.</span
						>
					</div>
					<GesperrtKnopf>Passkey einrichten</GesperrtKnopf>
				{/if}
			</div>
			<div class="zeile">
				{#if server.konto}
					<ZweiterFaktor email={server.konto} />
				{:else}
					<div class="inhalt">
						<span class="etikett"
							>Zweiter Faktor {#if leitung}<span class="marke pflicht">Pflicht für die Leitung</span
								>{/if}</span
						>
						<span class="leise"
							>Zusätzlich zum Passwort ein zweiter Nachweis beim Einloggen.{leitung
								? ' Ein Passkey zählt als zweiter Faktor.'
								: ''}</span
						>
					</div>
					<GesperrtKnopf>Zweiten Faktor einrichten</GesperrtKnopf>
				{/if}
			</div>
			<div class="zeile">
				{#if server.konto}
					<Geraete bind:this={geraete} />
				{:else}
					<span class="geraet" aria-hidden="true"><Icon name="shield-check" groesse={20} /></span>
					<div class="inhalt">
						<span class="etikett">Dieses Gerät <span class="marke">jetzt aktiv</span></span>
						<span class="leise"
							>Hier stehen im Echtbetrieb alle Geräte, auf denen du eingeloggt bist. Einzelne kannst
							du dann abmelden.</span
						>
					</div>
					<GesperrtKnopf>Andere Geräte abmelden</GesperrtKnopf>
				{/if}
			</div>
		</div>
	</section>

	<section class="abschnitt gefahr" aria-labelledby="konto-gefahr">
		<div class="worum">
			<span class="medaillon" aria-hidden="true"><Icon name="file-text" groesse={24} /></span>
			<h2 id="konto-gefahr">Deine Daten und dein Konto</h2>
			<p>Alles mitnehmen oder das Konto schließen.</p>
		</div>
		{#if dieses.echt}
			<div class="karte">
				<div class="zeile">
					<div class="inhalt">
						<span class="etikett">Daten bekommen oder Konto löschen</span>
						<span class="leise"
							>Sag dem Admin eurer Jungschar Bescheid. Selbst geht das hier später.</span
						>
					</div>
				</div>
			</div>
		{:else}
			<div class="karte">
				<div class="zeile">
					<div class="inhalt">
						<span class="etikett">Daten herunterladen</span>
						<span class="leise">Alle zu deinem Konto gespeicherten Daten in einer Datei.</span>
					</div>
					<GesperrtKnopf>Daten herunterladen</GesperrtKnopf>
				</div>
				<div class="zeile gefahrenzeile">
					<div class="inhalt">
						<span class="etikett">Konto löschen</span>
						<span class="leise"
							>Das Konto wird zuerst stillgelegt und lässt sich 90 Tage lang wiederherstellen.
							Danach werden die Daten endgültig gelöscht.</span
						>
					</div>
					<GesperrtKnopf variante="gefahr">Konto löschen</GesperrtKnopf>
				</div>
			</div>
		{/if}
	</section>
</div>

{#if !dieses.echt}
	<EmailAendern bind:offen={emailOffen} aktuell={konto.email} {leitung} />
{/if}

<style>
	.hinweis {
		margin-top: var(--abstand-4);
		max-width: 760px;
	}
	.abschnitte {
		margin-top: var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-5);
		max-width: 1200px;
	}
	/* Schmal: Erklärung über der Karte. Ab 900 px: Erklärung links, Karte rechts. */
	.abschnitt {
		display: grid;
		gap: var(--abstand-3);
		align-items: start;
	}
	@media (min-width: 900px) {
		.abschnitt {
			grid-template-columns: minmax(0, 280px) minmax(0, 1fr);
			gap: var(--abstand-6);
		}
		.worum {
			padding-top: var(--abstand-3);
		}
	}
	h2 {
		margin: 0 0 var(--abstand-1);
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
	}
	.worum p {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.5;
	}
	.karte {
		background: var(--flaeche);
		border-radius: var(--radius-gross);
		padding: 0 var(--abstand-4);
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		padding: var(--abstand-3) 0;
		border-top: 1px solid var(--farbe-linie);
	}
	.zeile:first-child {
		border-top: none;
	}
	.inhalt {
		flex: 1 1 220px;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.etikett {
		font-weight: 700;
	}
	.wert {
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.45;
	}
	.kreis {
		flex: none;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 48px;
		border-radius: 50%;
		background: var(--farbe);
		color: #fff;
		font-weight: 700;
	}
	.geraet {
		flex: none;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
	}
	.marke {
		margin-left: var(--abstand-1);
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--text);
		font-size: var(--text-etikett);
		font-weight: 700;
		white-space: nowrap;
	}
	.marke.pflicht {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	/* Gefahrenbereich: klar abgesetzt, am Ende. */
	.gefahr .karte {
		border: 1.5px solid var(--warnung-rand);
	}
	.gefahrenzeile .etikett {
		color: var(--warnung);
	}
	/* Dunkel (Runde 7.12.): weiße Initiale auf tiefer Farbe (siehe MarkenKreis). */
	:global(:root[data-modus='dunkel']) .kreis {
		--akzent: var(--akzent-tief);
		--erfolg: #2e6b32;
		--farbe-ocker-dunkel: #6e5226;
	}
	/* Design-Runde 13.12.: Medaillon je Abschnitt, Karten als Papierbogen mit
	   farbiger Oberkante, verbunden durch eine feine Linie links. */
	.worum {
		display: grid;
		grid-template-columns: 46px minmax(0, 1fr);
		column-gap: 14px;
		align-items: start;
	}
	.worum > :global(:not(.medaillon)) {
		grid-column: 2;
	}
	.medaillon {
		grid-row: 1 / span 3;
		width: 46px;
		height: 46px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background:
			radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.55), transparent 60%),
			color-mix(in srgb, var(--ton, var(--akzent)) 14%, var(--flaeche));
		color: var(--ton, var(--akzent));
		box-shadow:
			inset 0 0 0 1.5px color-mix(in srgb, var(--ton, var(--akzent)) 35%, transparent),
			0 0 0 4px color-mix(in srgb, var(--ton, var(--akzent)) 6%, transparent);
	}
	.abschnitt > .karte {
		position: relative;
		background:
			linear-gradient(var(--ton, var(--akzent)), var(--ton, var(--akzent))) top / 100% 3px no-repeat,
			var(--papier);
		color: var(--papier-text);
		box-shadow:
			0 0 0 1px var(--farbe-linie),
			0 12px 26px -20px rgb(0 0 0 / 0.4);
	}
	.gefahr {
		--ton: var(--farbe-wappen-rot);
	}
</style>
