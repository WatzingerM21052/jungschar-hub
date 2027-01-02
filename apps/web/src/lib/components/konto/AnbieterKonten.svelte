<script lang="ts">
	import { onMount } from 'svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import { melden } from '#lib/meldung.svelte.ts';
	import {
		ANBIETER_NAME,
		anbieterHolen,
		anbieterLoesen,
		anbieterVerknuepfen,
		rueckkehr,
		rueckkehrText,
		type Anbieter,
		type AnbieterStand
	} from '#lib/testraum/anbieter.ts';
	import { nachweiseHolen, type Nachweise } from '#lib/testraum/konto.ts';
	import AnbieterZeichen from './AnbieterZeichen.svelte';
	import Bestaetigen from './Bestaetigen.svelte';

	/*
	 * Google und GitHub mit dem eingeloggten Konto verknüpfen (Entscheidung 0041).
	 * Ohne eingerichteten Anbieter bleibt alles leer.
	 */
	let {
		email,
		fertig,
		oeffnen: hin = (adresse: string) => location.assign(adresse)
	}: {
		email: string;
		/** Nach dem Lösen sind andere Geräte ausgeloggt. */
		fertig?: () => void;
		/** Nur für Tests. */
		oeffnen?: (adresse: string) => void;
	} = $props();

	const uid = $props.id();
	let stand = $state<AnbieterStand | null>(null);
	let dialog = $state<HTMLDialogElement>();
	let ziel = $state<{ anbieter: Anbieter; loesen: boolean; nachweise: Nachweise } | null>(null);
	let bestaetigung = $state<Bestaetigen>();
	let hinweis = $state('');
	let beschaeftigt = $state(false);

	onMount(async () => {
		const r = rueckkehr();
		if (r?.ergebnis === 'ok') melden(rueckkehrText(r));
		else if (r) hinweis = rueckkehrText(r);
		stand = await anbieterHolen();
	});
	const verknuepft = (a: Anbieter) => stand?.verknuepft.find((v) => v.anbieter === a);
	const tag = (ms: number) =>
		new Date(ms).toLocaleDateString('de-AT', { day: 'numeric', month: 'numeric', year: 'numeric' });

	async function oeffnen(anbieter: Anbieter, loesen: boolean) {
		if (beschaeftigt) return;
		beschaeftigt = true;
		hinweis = '';
		const nachweise = await nachweiseHolen();
		beschaeftigt = false;
		if (!nachweise) {
			hinweis = 'Der Server ist gerade nicht erreichbar. Versuch es später noch einmal.';
			return;
		}
		ziel = { anbieter, loesen, nachweise };
		dialog?.showModal();
	}
	async function absenden(e: SubmitEvent) {
		e.preventDefault();
		if (beschaeftigt || !ziel) return;
		const { anbieter, loesen } = ziel;
		beschaeftigt = true;
		const beweis = await bestaetigung?.holen();
		if (beweis && loesen) {
			const r = await anbieterLoesen(anbieter, email, beweis);
			if (r.art === 'ok') {
				if (stand) stand.verknuepft = r.daten.verknuepft;
				dialog?.close();
				melden(`${ANBIETER_NAME[anbieter]} ist nicht mehr verknüpft.`);
				fertig?.();
			} else bestaetigung?.absage(r);
		} else if (beweis) {
			const r = await anbieterVerknuepfen(anbieter, email, beweis);
			if (r.art === 'ok') return hin(r.daten);
			bestaetigung?.absage(r);
		}
		beschaeftigt = false;
	}
</script>

<!-- Kommt man bei Google mit „Zurück“ wieder her, zeigt der Browser die Seite, wie sie war. -->
<svelte:window
	onpageshow={(e) => {
		if (e.persisted) beschaeftigt = false;
	}}
/>

{#if stand?.moeglich.length || hinweis}
	<div class="anbieter">
		{#each stand?.moeglich ?? [] as a (a)}
			{@const v = verknuepft(a)}
			<div class="eintrag">
				<span class="zeichen"><AnbieterZeichen anbieter={a} /></span>
				<div class="inhalt">
					<span class="etikett"
						>{ANBIETER_NAME[a]}
						{#if v}<span class="marke">verknüpft</span>{/if}</span
					>
					{#if v}
						<span class="leise"
							>{v.verwendet
								? `Zuletzt verwendet am ${tag(v.verwendet)}`
								: `Seit ${tag(v.erstellt)}`}</span
						>
					{/if}
				</div>
				<Knopf
					variante={v ? 'gefahr' : 'neben'}
					aria-label="{ANBIETER_NAME[a]} {v ? 'lösen' : 'verknüpfen'}"
					onclick={() => void oeffnen(a, !!v)}>{v ? 'Lösen' : 'Verknüpfen'}</Knopf
				>
			</div>
		{/each}
		<p class="fehler" role="alert">{hinweis}</p>
	</div>

	<dialog bind:this={dialog} aria-labelledby="{uid}-titel" onclose={() => (ziel = null)}>
		{#if ziel}
			<form class="blatt" onsubmit={absenden} novalidate>
				<h2 id="{uid}-titel">
					{ANBIETER_NAME[ziel.anbieter]}
					{ziel.loesen ? 'lösen' : 'verknüpfen'}
				</h2>
				<p class="leise">
					{#if ziel.loesen}
						Zum Einloggen brauchst du dann wieder dein Passwort oder einen Passkey. Andere Geräte
						werden ausgeloggt.
					{:else}
						{ANBIETER_NAME[ziel.anbieter]} ersetzt beim Einloggen dein Passwort und erfährt dabei, dass
						du den Jungschar-Hub nutzt. Wir speichern nur deine Kennnummer dort.
					{/if}
				</p>
				<Bestaetigen
					bind:this={bestaetigung}
					{email}
					aktion={ziel.loesen ? 'anbieter-loesen' : 'anbieter-verknuepfen'}
					passkeys={ziel.nachweise.passkeys}
					mitCode={ziel.nachweise.aktiv}
				/>
				<div class="knoepfe">
					<Knopf onclick={() => dialog?.close()}>Abbrechen</Knopf>
					<Knopf variante={ziel.loesen ? 'gefahr' : 'haupt'} type="submit" disabled={beschaeftigt}
						>{beschaeftigt
							? 'Einen Moment …'
							: ziel.loesen
								? 'Lösen'
								: `Weiter zu ${ANBIETER_NAME[ziel.anbieter]}`}</Knopf
					>
				</div>
			</form>
		{/if}
	</dialog>
{/if}

<style>
	.anbieter {
		display: grid;
		gap: var(--abstand-3);
		width: 100%;
	}
	.eintrag {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
	}
	.zeichen {
		flex: none;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 1.5px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		color: var(--text);
	}
	.inhalt {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.etikett {
		font-weight: 700;
	}
	.marke {
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--text);
		font-size: var(--text-etikett);
		white-space: nowrap;
	}
	.leise {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.5;
	}
	.fehler {
		margin: 0;
		color: var(--warnung);
		font-size: var(--text-mittel);
	}
	.fehler:empty {
		display: none;
	}
	dialog {
		border: none;
		padding: 0;
		border-radius: var(--radius-gross);
		width: min(480px, calc(100vw - 32px));
		background: var(--flaeche);
		color: var(--text);
		box-shadow: var(--schatten-ueberlagerung);
	}
	dialog::backdrop {
		background: rgba(11, 40, 42, 0.45);
	}
	.blatt {
		padding: var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-3);
	}
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.15;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: var(--abstand-2);
	}
</style>
