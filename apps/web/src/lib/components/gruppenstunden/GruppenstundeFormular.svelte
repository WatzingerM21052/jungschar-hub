<script lang="ts">
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Klappwahl from '#lib/components/Klappwahl.svelte';
	import {
		ART_TEXT,
		ZEIT_TEXT,
		type Gruppenstunde,
		type Jahreszeit,
		type Phase
	} from '#lib/demo/gruppenstunden.ts';
	import { gruppenstundeSpeichern } from '#lib/demo/zustand.svelte.ts';
	import { melden } from '#lib/meldung.svelte.ts';

	/*
	 * Gruppenstunde oder Bastelidee anlegen oder bearbeiten (Ausbau 13.12.),
	 * aufgebaut wie das Spiel-Formular: links worum es geht und die Phasen,
	 * rechts die Eckdaten. Phasen lassen sich hinzufügen und entfernen;
	 * verlinkte Spiele einer Phase bleiben beim Bearbeiten erhalten.
	 */
	let {
		offen = $bindable(false),
		gruppenstunde,
		ongespeichert
	}: {
		offen?: boolean;
		gruppenstunde?: Gruppenstunde;
		ongespeichert?: (id: string) => void;
	} = $props();

	const uid = $props.id();
	type Form = {
		titel: string;
		kurz: string;
		art: Gruppenstunde['art'];
		zeit: Jahreszeit;
		alterVon: number;
		alterBis: number;
		ziel: string;
		material: string;
		achtung: string;
		varianten: string;
		phasen: Phase[];
	};
	const leerePhase = (): Phase => ({ titel: '', minuten: 15, text: '' });
	const leer = (): Form => ({
		titel: '',
		kurz: '',
		art: 'gruppenstunde',
		zeit: 'ganzjaehrig',
		alterVon: 6,
		alterBis: 12,
		ziel: '',
		material: '',
		achtung: '',
		varianten: '',
		phasen: [
			{ titel: 'Ankommen', minuten: 10, text: '' },
			{ titel: 'Hauptteil', minuten: 40, text: '' },
			{ titel: 'Abschluss', minuten: 10, text: '' }
		]
	});
	let form = $state<Form>(leer());
	let fehler = $state<{ titel?: string; phasen?: string }>({});
	const summe = $derived(form.phasen.reduce((s, p) => s + (Number(p.minuten) || 0), 0));

	let warOffen = false;
	$effect.pre(() => {
		if (offen && !warOffen) {
			const g = gruppenstunde;
			form = g
				? {
						titel: g.titel,
						kurz: g.kurz,
						art: g.art,
						zeit: g.zeit,
						alterVon: g.alterVon,
						alterBis: g.alterBis,
						ziel: g.ziel,
						material: g.material.join('\n'),
						achtung: (g.achtung ?? []).join('\n'),
						varianten: (g.varianten ?? []).join('\n'),
						phasen: g.phasen.map((p) => ({ ...p, spiele: p.spiele ? [...p.spiele] : undefined }))
					}
				: leer();
			fehler = {};
		}
		warOffen = offen;
	});

	function pruefen() {
		fehler = {
			titel: form.titel.trim() ? undefined : 'Wie heißt die Idee?',
			phasen: form.phasen.some((p) => p.titel.trim() || p.text.trim())
				? undefined
				: 'Beschreib mindestens eine Phase.'
		};
		return !fehler.titel && !fehler.phasen;
	}
	function speichern() {
		const id = gruppenstundeSpeichern(
			{
				titel: form.titel,
				kurz: form.kurz,
				art: form.art,
				zeit: form.zeit,
				alterVon: Number(form.alterVon),
				alterBis: Number(form.alterBis),
				ziel: form.ziel,
				material: form.material.split('\n'),
				achtung: form.achtung.split('\n'),
				varianten: form.varianten.split('\n'),
				phasen: form.phasen.map((p) => ({ ...p, minuten: Number(p.minuten) })),
				dauer: summe
			},
			gruppenstunde?.id
		);
		if (!id) return;
		melden(gruppenstunde ? 'Gespeichert.' : `„${form.titel.trim()}“ steht jetzt in der Sammlung.`);
		ongespeichert?.(id);
	}
</script>

<Bestaetigung
	bind:offen
	groesse="gross"
	titel={gruppenstunde ? 'Idee bearbeiten' : 'Neue Gruppenstunde oder Bastelidee'}
	bestaetigenText={gruppenstunde ? 'Speichern' : 'Anlegen'}
	rueckmeldung="speichern"
	{pruefen}
	onbestaetigen={speichern}
>
	<div class="dialog-spalten">
		<div class="spalte">
			<Feld id="gs-titel-{uid}" label="Name" pflicht fehler={fehler.titel}>
				{#snippet children(a)}
					<input {...a} type="text" maxlength="40" bind:value={form.titel} autocomplete="off" />
				{/snippet}
			</Feld>
			<Feld id="gs-kurz-{uid}" label="In einem Satz" hilfe="Steht auf der Karte.">
				{#snippet children(a)}
					<input {...a} type="text" maxlength="70" bind:value={form.kurz} autocomplete="off" />
				{/snippet}
			</Feld>
			<Feld id="gs-ziel-{uid}" label="Worum es geht" hilfe="Ein bis zwei Sätze.">
				{#snippet children(a)}
					<textarea {...a} rows="2" maxlength="300" bind:value={form.ziel}></textarea>
				{/snippet}
			</Feld>

			<fieldset class="phasen">
				<legend>Ablauf in Phasen <span class="summe">zusammen {summe} Min</span></legend>
				{#if fehler.phasen}<p class="fehler" role="alert">{fehler.phasen}</p>{/if}
				{#each form.phasen as phase, i (i)}
					<div class="phase">
						<div class="phase-kopf">
							<Feld id="gs-ph-titel-{uid}-{i}" label="Phase {i + 1}">
								{#snippet children(a)}
									<input {...a} type="text" maxlength="40" bind:value={phase.titel} />
								{/snippet}
							</Feld>
							<Feld id="gs-ph-min-{uid}-{i}" label="Minuten">
								{#snippet children(a)}
									<input
										{...a}
										type="number"
										min="0"
										max="300"
										inputmode="numeric"
										bind:value={phase.minuten}
									/>
								{/snippet}
							</Feld>
							{#if form.phasen.length > 1}
								<button
									type="button"
									class="weg"
									aria-label="Phase {i + 1} entfernen"
									onclick={() => form.phasen.splice(i, 1)}
									><Icon name="trash" groesse={18} /></button
								>
							{:else}<span></span>{/if}
						</div>
						<Feld id="gs-ph-text-{uid}-{i}" label="Was passiert">
							{#snippet children(a)}
								<textarea {...a} rows="2" maxlength="600" bind:value={phase.text}></textarea>
							{/snippet}
						</Feld>
					</div>
				{/each}
				<button type="button" class="hinzu" onclick={() => form.phasen.push(leerePhase())}>
					<Icon name="plus" groesse={16} /> Phase hinzufügen
				</button>
			</fieldset>
		</div>
		<div class="spalte">
			<div class="zwei">
				<Feld id="gs-art-{uid}" label="Art" pflicht>
					{#snippet children(a)}
						<Klappwahl
							{...a}
							art="feld"
							wert={form.art}
							optionen={Object.entries(ART_TEXT).map(([wert, text]) => ({ wert, text }))}
							onwahl={(w) => (form.art = w as Form['art'])}
						/>
					{/snippet}
				</Feld>
				<Feld id="gs-zeit-{uid}" label="Wann im Jahr" pflicht>
					{#snippet children(a)}
						<Klappwahl
							{...a}
							art="feld"
							wert={form.zeit}
							optionen={Object.entries(ZEIT_TEXT).map(([wert, text]) => ({ wert, text }))}
							onwahl={(w) => (form.zeit = w as Jahreszeit)}
						/>
					{/snippet}
				</Feld>
			</div>
			<div class="zwei">
				<Feld id="gs-von-{uid}" label="Alter von" pflicht>
					{#snippet children(a)}
						<input
							{...a}
							type="number"
							min="3"
							max="99"
							inputmode="numeric"
							bind:value={form.alterVon}
						/>
					{/snippet}
				</Feld>
				<Feld id="gs-bis-{uid}" label="bis" pflicht>
					{#snippet children(a)}
						<input
							{...a}
							type="number"
							min="3"
							max="99"
							inputmode="numeric"
							bind:value={form.alterBis}
						/>
					{/snippet}
				</Feld>
			</div>
			<Feld id="gs-material-{uid}" label="Material" hilfe="Eine Sache je Zeile.">
				{#snippet children(a)}
					<textarea {...a} rows="4" maxlength="800" bind:value={form.material}></textarea>
				{/snippet}
			</Feld>
			<Feld
				id="gs-achtung-{uid}"
				label="Darauf achten"
				hilfe="Sicherheit, Allergien, Absprachen; ein Hinweis je Zeile."
			>
				{#snippet children(a)}
					<textarea {...a} rows="2" maxlength="600" bind:value={form.achtung}></textarea>
				{/snippet}
			</Feld>
			<Feld id="gs-varianten-{uid}" label="Varianten" hilfe="Eine Abwandlung je Zeile.">
				{#snippet children(a)}
					<textarea {...a} rows="2" maxlength="600" bind:value={form.varianten}></textarea>
				{/snippet}
			</Feld>
		</div>
	</div>
</Bestaetigung>

<style>
	.spalte {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.zwei {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--abstand-3);
	}
	textarea {
		resize: vertical;
	}
	.phasen {
		margin: 0;
		padding: 0;
		border: 0;
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	.phasen legend {
		padding: 0;
		margin-bottom: var(--abstand-2);
		font-weight: 700;
	}
	.summe {
		margin-left: var(--abstand-2);
		font-weight: 400;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.phase {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-2);
		padding: var(--abstand-3);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
	}
	.phase-kopf {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 6.5em 44px;
		gap: var(--abstand-2);
		align-items: end;
	}
	.weg,
	.hinzu {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		min-height: 44px;
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text);
		font: inherit;
		cursor: pointer;
	}
	.hinzu {
		align-self: flex-start;
		padding: 0 var(--abstand-3);
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-size: var(--text-klein);
	}
</style>
