<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { feedbackArten, type FeedbackArt } from '#lib/feedback.ts';

	/*
	 * Feedback & Kontakt „Gespräch“ (Design-Runde 13.12.): wie ein Messenger.
	 * Das Team grüßt, drei Antworten stehen zur Wahl und öffnen das Formular.
	 * Keine Live-Antworten, nur der Einstieg.
	 */
	let { onoeffnen }: { onoeffnen: (art: FeedbackArt) => void } = $props();
</script>

<div class="gespraech">
	<div class="leiste" aria-hidden="true">
		<span class="bild">JH</span>
		<span class="wer"
			><strong>Team Jungschar-Hub</strong><span>ehrenamtlich, aus der Pfarre</span></span
		>
	</div>
	<div class="verlauf">
		<p class="tag" aria-hidden="true">Heute</p>
		<div class="blase team">
			<span class="bild" aria-hidden="true">JH</span>
			<p>Hallo! Hier schreibst du dem Team hinter dem Jungschar-Hub. Worum geht's?</p>
		</div>
		<ul class="antworten" aria-label="Worum geht's?">
			{#each feedbackArten as a (a.art)}
				<li>
					<button
						type="button"
						class="antwort"
						class:rot={a.art === 'fehler'}
						aria-haspopup="dialog"
						onclick={() => onoeffnen(a.art)}
					>
						<Icon name={a.icon} groesse={18} />
						<span><strong>{a.titel}</strong><span>{a.hinweis}</span></span>
					</button>
				</li>
			{/each}
		</ul>
		<div class="blase team">
			<span class="bild" aria-hidden="true">JH</span>
			<p>
				Der Betreff steht dann schon da. Bei Fehlern kannst du die Seite und dein Gerät mitschicken.
				In der Testversion wird nichts verschickt und nichts gespeichert.
			</p>
		</div>
	</div>
</div>

<style>
	.gespraech {
		margin-top: var(--abstand-4);
		max-width: 720px;
		border-radius: var(--radius-gross);
		overflow: hidden;
		background:
			radial-gradient(
					circle at 20% 20%,
					color-mix(in srgb, var(--akzent) 6%, transparent) 2px,
					transparent 3px
				)
				0 0 / 26px 26px,
			color-mix(in srgb, var(--akzent) 5%, var(--flaeche));
		box-shadow: inset 0 0 0 1px var(--farbe-linie);
	}
	.leiste {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px 16px;
		background: var(--akzent);
		color: var(--flaeche);
	}
	.leiste .bild {
		background: var(--flaeche);
		color: var(--akzent);
	}
	.wer {
		display: grid;
		line-height: 1.25;
	}
	.wer span {
		font-size: var(--text-etikett);
		opacity: 0.85;
	}
	.verlauf {
		display: grid;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
	}
	.tag {
		justify-self: center;
		margin: 0;
		padding: 2px 12px;
		border-radius: var(--radius-pille);
		background: var(--flaeche);
		color: var(--text-leise);
		font-size: var(--text-etikett);
	}
	.blase {
		display: grid;
		grid-template-columns: 36px minmax(0, 1fr);
		gap: 10px;
		align-items: end;
		max-width: 86%;
	}
	.blase p {
		margin: 0;
		padding: 10px 14px;
		border-radius: 16px 16px 16px 4px;
		background: var(--flaeche);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.12);
		line-height: 1.5;
	}
	.bild {
		width: 36px;
		height: 36px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--akzent);
		color: var(--flaeche);
		font-size: 0.8rem;
		font-weight: 700;
	}
	.antworten {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		justify-items: end;
		gap: var(--abstand-2);
	}
	.antwort {
		display: flex;
		align-items: center;
		gap: 10px;
		max-width: 100%;
		min-height: 48px;
		padding: 10px 16px;
		border: 0;
		border-radius: 16px 16px 4px 16px;
		background: var(--akzent);
		color: var(--flaeche);
		font: inherit;
		text-align: left;
		cursor: pointer;
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.15);
	}
	.antwort.rot {
		background: var(--farbe-wappen-rot);
	}
	.antwort:hover {
		filter: brightness(1.08);
	}
	.antwort:focus-visible {
		outline: 3px solid var(--farbe-gelb);
		outline-offset: 2px;
	}
	.antwort span {
		display: grid;
	}
	.antwort span span {
		font-size: var(--text-klein);
		opacity: 0.9;
	}
	@media (max-width: 559px) {
		.blase {
			max-width: 100%;
		}
		.verlauf {
			padding: var(--abstand-3);
		}
	}
</style>
