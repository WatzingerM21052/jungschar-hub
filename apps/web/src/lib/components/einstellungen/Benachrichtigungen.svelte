<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Schalter from '#lib/components/Schalter.svelte';
	import type { Bereich } from '#lib/benachrichtigung/modell.ts';
	import { benachrichtigung, benachrichtigungSetzen } from '#lib/demo/benachrichtigung.svelte.ts';
	import { meineMiniIds } from '#lib/demo/familie.svelte.ts';
	import { minisErinnerung, minisErinnerungSetzen } from '#lib/demo/minisErinnerung.svelte.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import ErinnerungsWahl from './ErinnerungsWahl.svelte';

	/*
	 * Einstellungen, Bereich „Benachrichtigungen“ (User 24.12.): je Thema ein
	 * Schalter, bei Terminen dazu wann. Alles wirkt schon in der Glocke.
	 */
	const e = $derived(benachrichtigung());
	const leitung = $derived(demo.hauptrolle === 'leitung');
	const hatMinis = $derived(meineMiniIds().length > 0);
	const minis = $derived(minisErinnerung());
	const setzen = (b: Bereich, teil: Partial<(typeof e)[Bereich]>) =>
		benachrichtigungSetzen({ [b]: { ...e[b], ...teil } });
	const ZEITLICH = [
		{
			id: 'termine',
			label: 'Termine und Gruppenstunden',
			text: 'Erinnerung vor dem Beginn'
		},
		{ id: 'aktionen', label: 'Aktionen und Lager', text: 'Damit Gepäck und Anfahrt passen' }
	] as const;
</script>

<p class="info">
	<Icon name="bell" groesse={20} />
	<span
		>Erinnerungen erscheinen derzeit in der Glocke der App. Nachrichten aufs Handy folgen später.</span
	>
</p>

<div class="karte">
	<h3>Erinnerungen</h3>
	{#each ZEITLICH as z (z.id)}
		<div class="thema">
			<Schalter
				id="b-{z.id}"
				label={z.label}
				beschreibung={z.text}
				bind:an={() => e[z.id].an, (an) => setzen(z.id, { an })}
			/>
			{#if e[z.id].an}
				<div class="wann">
					<ErinnerungsWahl
						id="b-{z.id}-wann"
						wofuer={z.label}
						zeiten={e[z.id].vorher}
						onaendern={(vorher) => setzen(z.id, { vorher })}
					/>
				</div>
			{/if}
		</div>
	{/each}
	{#if hatMinis}
		<div class="thema">
			<Schalter
				id="minis-woche"
				label="Minis: eine Woche vorher"
				beschreibung="Am Sonntag, bevor die Dienstwoche beginnt"
				bind:an={() => minis.wocheVorher, (an) => minisErinnerungSetzen({ wocheVorher: an })}
			/>
		</div>
		<div class="thema">
			<Schalter
				id="minis-vortag"
				label="Minis: am Vortag"
				beschreibung="Am Tag vor jedem Gottesdienst der Dienstwoche"
				bind:an={() => minis.vortag, (an) => minisErinnerungSetzen({ vortag: an })}
			/>
		</div>
	{/if}
</div>

<div class="karte">
	<h3>Neues</h3>
	<div class="thema">
		<Schalter
			id="b-neuigkeiten"
			label="Neuigkeiten"
			beschreibung="Infos und Elternbriefe. Auf der Seite „Neuigkeiten“ stehen sie immer."
			bind:an={() => e.neuigkeiten, (an) => benachrichtigungSetzen({ neuigkeiten: an })}
		/>
	</div>
	{#if leitung}
		<div class="thema">
			<Schalter
				id="b-aufgaben"
				label="Aufgaben der Leitung"
				beschreibung="Zum Beispiel eine fehlende Anwesenheit"
				bind:an={() => e.aufgaben, (an) => benachrichtigungSetzen({ aufgaben: an })}
			/>
		</div>
		<div class="thema">
			<Schalter
				id="b-anfragen"
				label="Anfragen"
				beschreibung="Neue Anmeldungen und Aufnahmen"
				bind:an={() => e.anfragen, (an) => benachrichtigungSetzen({ anfragen: an })}
			/>
		</div>
	{/if}
	<p class="immer">Absagen und Änderungen kommen immer, damit niemand vor der Tür steht.</p>
</div>

<div class="karte">
	<h3>Ruhezeit</h3>
	<div class="thema">
		<Schalter
			id="b-ruhe"
			label="In der Nacht nicht erinnern"
			beschreibung="Fällt eine Erinnerung hinein, kommt sie schon vorher."
			bind:an={() => e.ruhe.an, (an) => benachrichtigungSetzen({ ruhe: { ...e.ruhe, an } })}
		/>
		{#if e.ruhe.an}
			<div class="uhr">
				{#each [['von', 'Von'], ['bis', 'Bis']] as const as [feld, name] (feld)}
					<label
						>{name}
						<input
							type="time"
							value={e.ruhe[feld]}
							onchange={(ev) => {
								const wert = ev.currentTarget.value;
								if (wert) benachrichtigungSetzen({ ruhe: { ...e.ruhe, [feld]: wert } });
								else ev.currentTarget.value = e.ruhe[feld];
							}}
						/></label
					>
				{/each}
			</div>
		{/if}
	</div>
</div>

<style>
	.info {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		margin: 0;
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text);
		font-size: var(--text-mittel);
		line-height: 1.45;
	}
	.info :global(svg) {
		flex: none;
		color: var(--akzent-dunkel);
	}
	h3 {
		margin: 0;
		font-size: var(--text-h3);
	}
	.thema + .thema {
		border-top: 1px solid var(--farbe-linie);
	}
	.wann {
		display: grid;
		gap: var(--abstand-1);
		padding-bottom: var(--abstand-3);
	}
	.immer {
		margin: 0;
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.uhr {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-4);
		padding-bottom: var(--abstand-3);
	}
	.uhr label {
		display: inline-flex;
		align-items: center;
		gap: var(--abstand-2);
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.uhr input {
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-knopf);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
	}
</style>
