<script lang="ts">
	import { page } from '$app/state';
	import Bestaetigung from '#lib/components/Bestaetigung.svelte';
	import ErfolgKnopf from '#lib/components/ErfolgKnopf.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { kopieren } from '#lib/kopieren.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { geraet } from '#lib/testraum/art.ts';
	import {
		aboBeenden,
		aboHolen,
		aboLinks,
		aboNeu,
		type AboStand
	} from '#lib/testraum/kalenderAbo.ts';
	import { absageText } from '#lib/testraum/kinder.ts';

	/*
	 * Kalender-Abo (Entscheidung 0048): ein geheimer Link, den Google, Apple und
	 * Outlook selbst abholen. Im Testbereich gibt es nur die Vorschau.
	 */
	let { offen = $bindable(false) }: { offen?: boolean } = $props();

	const uid = $props.id();
	let stand = $state<AboStand | null>(null);
	let fehler = $state('');
	let beschaeftigt = $state(false);
	let frage = $state<'neu' | 'beenden' | null>(null);
	let frageOffen = $state(false);
	const links = $derived(stand?.code ? aboLinks(page.url.origin, stand.code) : null);

	$effect(() => {
		if (offen && geraet.echt) void laden();
	});
	async function laden() {
		fehler = '';
		const neu = await aboHolen();
		if (neu) stand = neu;
		else fehler = 'Der Server ist gerade nicht erreichbar. Versuch es später noch einmal.';
	}
	async function erstellen(): Promise<string | undefined> {
		const r = await aboNeu();
		if (r.art !== 'ok') return absageText(r);
		stand = r.daten;
	}
	async function erstesMal() {
		if (beschaeftigt) return;
		beschaeftigt = true;
		fehler = (await erstellen()) ?? '';
		beschaeftigt = false;
	}
	async function beenden(): Promise<string | undefined> {
		const r = await aboBeenden();
		if (r.art !== 'ok') return absageText(r);
		stand = r.daten;
		melden('Kalender-Abo beendet.');
	}
	function fragen(was: 'neu' | 'beenden') {
		frage = was;
		frageOffen = true;
	}
	const tag = (ms: number) =>
		new Date(ms).toLocaleDateString('de-AT', { day: 'numeric', month: 'long' });
</script>

<Bestaetigung
	bind:offen
	titel="Kalender abonnieren"
	icon="calendar-plus"
	erklaerung="Neue und geänderte Termine kommen von selbst in deinen Kalender."
	bestaetigenText="Fertig"
	abbrechen={false}
>
	<div class="abo">
		{#if !geraet.echt}
			<p class="leise">Im Testbereich gibt es keinen Link. Mit deinem echten Konto geht es hier.</p>
		{:else if links}
			<div class="wege">
				<a class="weg" href={links.webcal} rel="external">
					<Icon name="smartphone" groesse="1.3em" /><span>iPhone, Mac, Outlook</span>
				</a>
				<a class="weg" href={links.google} target="_blank" rel="external noreferrer">
					<Icon name="calendar-days" groesse="1.3em" /><span>Google Kalender</span>
				</a>
			</div>
			<div class="feld">
				<label for="{uid}-link">Oder den Link kopieren</label>
				<div class="zeile">
					<input
						id="{uid}-link"
						type="text"
						readonly
						value={links.https}
						onfocus={(e) => e.currentTarget.select()}
						aria-describedby="{uid}-geheim"
					/>
					<ErfolgKnopf
						art="kopieren"
						zuerst
						pruefen={() => !!navigator.clipboard}
						onaktion={() => kopieren(links.https, 'Link kopiert.')}>Kopieren</ErfolgKnopf
					>
				</div>
				<p class="leise" id="{uid}-geheim">
					<Icon name="lock" groesse="1em" /> Nur für dich: Wer den Link hat, sieht deine Termine.
				</p>
			</div>
			<div class="fuss">
				<span class="leise"
					>{stand?.abgerufen
						? `Zuletzt abgeholt am ${tag(stand.abgerufen)}`
						: 'Noch nie abgeholt'}</span
				>
				<span class="knoepfe">
					<Knopf onclick={() => fragen('neu')}>Neuer Link</Knopf>
					<Knopf variante="gefahr" onclick={() => fragen('beenden')}>Beenden</Knopf>
				</span>
			</div>
		{:else if stand?.aktiv}
			<p>Dein Abo läuft. Den Link siehst du, wenn du dich mit Passkey oder Code einloggst.</p>
			<div><Knopf variante="gefahr" onclick={() => fragen('beenden')}>Beenden</Knopf></div>
		{:else if stand}
			<ul>
				<li><Icon name="calendar-days" groesse="1.2em" />Deine Termine und Minis-Dienste</li>
				<li><Icon name="eye-off" groesse="1.2em" />Ohne Namen</li>
				<li><Icon name="clock" groesse="1.2em" />Änderungen brauchen ein paar Stunden</li>
			</ul>
			<Knopf variante="haupt" onclick={() => void erstesMal()} disabled={beschaeftigt}
				>{beschaeftigt ? 'Einen Moment …' : 'Link erstellen'}</Knopf
			>
		{:else if !fehler}
			<p class="leise">Einen Moment …</p>
		{/if}
		<p class="fehler" role="alert">{fehler}</p>
	</div>
</Bestaetigung>

<Bestaetigung
	bind:offen={frageOffen}
	titel={frage === 'neu' ? 'Neuer Link?' : 'Abo beenden?'}
	bestaetigenText={frage === 'neu' ? 'Neuer Link' : 'Beenden'}
	gefaehrlich
	absenden={() => (frage === 'neu' ? erstellen() : beenden())}
>
	<p>
		{frage === 'neu'
			? 'Der alte Link gilt dann nicht mehr. Abonniere den Kalender danach auf allen Geräten neu.'
			: 'Dein Kalender bekommt keine neuen Termine mehr. Die alten löschst du dort selbst.'}
	</p>
</Bestaetigung>

<style>
	.abo,
	.feld {
		display: grid;
		gap: var(--abstand-3);
		min-width: 0;
	}
	.feld {
		gap: var(--abstand-2);
	}
	p {
		margin: 0;
	}
	ul {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
	}
	.wege {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--abstand-2);
	}
	.weg {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--abstand-2);
		min-height: 84px;
		padding: var(--abstand-3);
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		color: var(--text);
		font-weight: 700;
		text-align: center;
		text-decoration: none;
	}
	.weg:hover {
		border-color: var(--akzent);
	}
	.weg:focus-visible,
	input:focus-visible {
		outline: 3px solid var(--farbe-petrol-500);
		outline-offset: 1px;
	}
	label {
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.zeile,
	.fuss,
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2);
	}
	.fuss {
		justify-content: space-between;
		padding-top: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	input {
		flex: 1 1 180px;
		min-width: 0;
		min-height: 44px;
		padding: var(--abstand-2) var(--abstand-3);
		border: 1.5px dashed var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--hintergrund);
		color: var(--text);
		font: inherit;
		font-size: var(--text-mittel);
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.fehler {
		color: var(--warnung);
	}
	.fehler:empty {
		display: none;
	}
</style>
