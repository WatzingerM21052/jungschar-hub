<script lang="ts">
	import Knopf from '#lib/components/Knopf.svelte';
	import MehrMenue from '#lib/components/MehrMenue.svelte';
	import type { KatalogAnsicht as Ansicht } from './text.ts';

	/*
	 * Bedienzeile des Katalogs (Rework P9c, Spez. §5; P9c2, E-P9c2-3): „Gehe
	 * zu“ mit einem Datumsfeld, „Heute“ und „⋯“ in einer Zeile. Im „⋯“ der
	 * Abschnitt „Ansicht“ (Ausführlich/Kompakt) und die Aktionen der gewählten
	 * Ausgabe (Drucken, für die Leitung Titel und Gruß). Was „Gehe zu“ nicht
	 * findet, steht in einer `status`-Meldung darunter. Enter im Feld sucht
	 * erneut, auch nach demselben Tag. „Heute“ leert das Feld: Der Datumswähler
	 * am Handy meldet denselben Tag sonst kein zweites Mal.
	 */
	let {
		ansicht,
		onansicht,
		ongehezu,
		onheute,
		meldung = '',
		bezeichnung,
		aktionen = []
	}: {
		ansicht: Ansicht;
		onansicht: (a: Ansicht) => void;
		ongehezu: (tag: string) => void;
		onheute: () => void;
		meldung?: string;
		/** Name der gewählten Ausgabe, für „Weitere Aktionen: …“. */
		bezeichnung: string;
		/** Einträge unter dem Trenner, z. B. „Drucken oder als PDF“. */
		aktionen?: { text: string; aktion: () => void }[];
	} = $props();

	const uid = $props.id();
	let tag = $state('');
	const ansichten: { id: Ansicht; text: string }[] = [
		{ id: 'ausfuehrlich', text: 'Ausführlich' },
		{ id: 'kompakt', text: 'Kompakt' }
	];
</script>

<div class="werkzeug">
	<label class="gehe-zu" for="gehe-zu-{uid}">
		<span>Gehe zu</span>
		<input
			id="gehe-zu-{uid}"
			type="date"
			bind:value={tag}
			onchange={() => tag && ongehezu(tag)}
			onkeydown={(e) => {
				if (e.key === 'Enter' && tag) {
					e.preventDefault();
					ongehezu(tag);
				}
			}}
		/>
	</label>
	<Knopf
		onclick={() => {
			tag = '';
			onheute();
		}}>Heute</Knopf
	>
	<MehrMenue
		{bezeichnung}
		abschnitte={[
			{
				abschnitt: 'Ansicht',
				wahl: ansichten.map((a) => ({
					text: a.text,
					gewaehlt: ansicht === a.id,
					aktion: () => onansicht(a.id)
				}))
			}
		]}
		eintraege={aktionen}
	/>
</div>
<p class="meldung" role="status">{meldung}</p>

<style>
	/* Eine Zeile, auch bei 390 px: Das Feld nimmt den Rest der Breite. */
	.werkzeug {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		max-width: 960px;
		min-width: 0;
	}
	.gehe-zu {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		flex: 1 1 auto;
		min-width: 0;
		font-weight: 700;
		white-space: nowrap;
	}
	input {
		font: inherit;
		min-height: 44px;
		min-width: 7.6em;
		flex: 1 1 auto;
		padding: 0 var(--abstand-2);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
	}
	/* Am Handy steht „Gehe zu“ klein über dem Feld, damit das Datum ganz zu sehen ist (H-LAY-04). */
	@media (max-width: 759px) {
		.werkzeug {
			align-items: flex-end;
		}
		.gehe-zu {
			flex-direction: column;
			align-items: stretch;
			gap: 2px;
			font-size: var(--text-klein);
		}
		input {
			flex: none;
			width: 100%;
			box-sizing: border-box;
			font-size: 1rem;
			font-weight: 400;
		}
	}
	@media (min-width: 760px) {
		.gehe-zu {
			flex: 0 1 auto;
		}
		input {
			padding: 0 var(--abstand-3);
		}
	}
	.meldung {
		margin: var(--abstand-2) 0 0;
		min-height: 1.45em;
		color: var(--text);
		font-weight: 700;
	}
	.meldung:empty {
		min-height: 0;
		margin: 0;
	}
</style>
