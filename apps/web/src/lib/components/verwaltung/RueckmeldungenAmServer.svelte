<script lang="ts">
	import { onMount } from 'svelte';
	import Blaettern from '#lib/components/Blaettern.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import Leer from '#lib/components/Leer.svelte';
	import { rueckmeldungen, rueckmeldungenLaden } from '#lib/echt/feedback.svelte.ts';
	import { antwortLink, feedbackArten, seiteLesbar, type FeedbackArt } from '#lib/feedback.ts';
	import { formatTagJahr, formatUhrzeit } from '#lib/format.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { rueckmeldungErledigen, type ServerRueckmeldung } from '#lib/testraum/feedback.ts';
	import { fehlerText } from '#lib/testraum/konto.ts';

	/*
	 * Was über „Feedback & Kontakt“ kam (Entscheidung 0026): Offenes zuerst,
	 * Erledigtes zugeklappt darunter. Geantwortet wird per E-Mail.
	 */
	const PRO_SEITE = 60;
	const liste = $derived(rueckmeldungen());
	const offen = $derived(liste?.filter((r) => r.erledigt === null) ?? []);
	const erledigt = $derived(liste?.filter((r) => r.erledigt !== null) ?? []);
	let fehlt = $state(false);
	let seiteOffen = $state(0);
	let seiteErledigt = $state(0);

	async function laden() {
		fehlt = !(await rueckmeldungenLaden());
	}
	onMount(laden);

	const art = (a: FeedbackArt) => feedbackArten.find((f) => f.art === a)!;
	const wann = (ms: number) => {
		const iso = new Date(ms).toISOString();
		return `${formatTagJahr(iso)}, ${formatUhrzeit(iso)}`;
	};
	const teil = (alle: ServerRueckmeldung[], seite: number) => {
		const s = Math.min(seite, Math.max(0, Math.ceil(alle.length / PRO_SEITE) - 1));
		return alle.slice(s * PRO_SEITE, (s + 1) * PRO_SEITE);
	};

	async function setzen(r: ServerRueckmeldung, ja: boolean) {
		const e = await rueckmeldungErledigen(r.id, ja);
		await laden();
		if (e.art !== 'ok') return melden(fehlerText(e));
		if (ja) melden(`„${r.betreff}“ ist erledigt.`, { rueckgaengig: () => setzen(r, false) });
	}
</script>

{#snippet karte(r: ServerRueckmeldung)}
	<li class="nachricht" class:rot={r.art === 'fehler'}>
		<div class="oben">
			<span class="art"
				><Icon name={art(r.art).icon} groesse={18} />
				{{ feedback: 'Feedback', fehler: 'Fehler', kontakt: 'Frage' }[r.art]}</span
			>
			<span class="leise">{wann(r.am)}</span>
		</div>
		<h3>{r.betreff}</h3>
		<p class="text">{r.nachricht}</p>
		{#if r.seite || r.geraet}
			<p class="leise">
				{[r.seite && `Seite ${seiteLesbar(r.seite)}`, r.geraet].filter(Boolean).join(', ')}
			</p>
		{/if}
		<p class="leise">Von {r.name}, {r.email}</p>
		{#if r.erledigt !== null}
			<p class="leise">
				Erledigt am {wann(r.erledigt)}{r.erledigtVon ? ` von ${r.erledigtVon}` : ''}
			</p>
		{/if}
		<div class="knoepfe">
			<!-- eslint-disable svelte/no-navigation-without-resolve -- öffnet das E-Mail-Programm, keine Seite -->
			<a
				class="antwort"
				href={antwortLink(r.email, r.betreff)}
				aria-label="Per E-Mail antworten: {r.name}, {r.betreff}"
				><Icon name="mail" groesse={18} /> Antworten</a
			>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{#if r.erledigt === null}
				<Knopf variante="haupt" aria-label="Erledigt: {r.betreff}" onclick={() => setzen(r, true)}
					>Erledigt</Knopf
				>
			{:else}
				<Knopf aria-label="Wieder öffnen: {r.betreff}" onclick={() => setzen(r, false)}
					>Wieder öffnen</Knopf
				>
			{/if}
		</div>
	</li>
{/snippet}

{#if fehlt}
	<Leer
		titel="Gerade nicht erreichbar"
		text="Der Server antwortet nicht. Vielleicht fehlen hier neue Nachrichten."
	>
		{#snippet aktion()}
			<Knopf onclick={() => void laden()}>Noch einmal versuchen</Knopf>
		{/snippet}
	</Leer>
{/if}
{#if !liste}
	{#if !fehlt}<Ladegeruest karten={2} />{/if}
{:else}
	{#if offen.length}
		<ul class="liste" aria-label="Offene Rückmeldungen">
			{#each teil(offen, seiteOffen) as r (r.id)}{@render karte(r)}{/each}
		</ul>
		{#if offen.length > PRO_SEITE}
			<Blaettern
				seite={seiteOffen}
				proSeite={PRO_SEITE}
				gesamt={offen.length}
				was="Offene Rückmeldungen"
				onseite={(s) => (seiteOffen = s)}
			/>
		{/if}
	{:else if !fehlt}
		<Leer
			titel="Keine offenen Rückmeldungen"
			text="Was jemand über „Feedback & Kontakt“ schreibt, erscheint hier."
		/>
	{/if}
	{#if erledigt.length}
		<details class="erledigt">
			<summary>Erledigt ({erledigt.length})</summary>
			<ul class="liste" aria-label="Erledigte Rückmeldungen">
				{#each teil(erledigt, seiteErledigt) as r (r.id)}{@render karte(r)}{/each}
			</ul>
			{#if erledigt.length > PRO_SEITE}
				<Blaettern
					seite={seiteErledigt}
					proSeite={PRO_SEITE}
					gesamt={erledigt.length}
					was="Erledigte Rückmeldungen"
					onseite={(s) => (seiteErledigt = s)}
				/>
			{/if}
		</details>
	{/if}
{/if}

<style>
	.liste {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--abstand-3);
	}
	.nachricht {
		max-width: 760px;
		background: var(--papier);
		color: var(--papier-text);
		box-shadow: 0 0 0 1px var(--farbe-linie);
		border-radius: var(--radius-gross);
		padding: var(--abstand-4) var(--abstand-5);
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.oben {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--abstand-1) var(--abstand-3);
	}
	.art {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.rot .art {
		color: var(--warnung);
	}
	h3,
	p {
		margin: 0;
		overflow-wrap: anywhere;
	}
	.text {
		line-height: 1.5;
		white-space: pre-line;
		max-width: 70ch;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.45;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		margin-top: var(--abstand-2);
	}
	.antwort {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		font-weight: 700;
	}
	.erledigt {
		margin-top: var(--abstand-4);
	}
	summary {
		cursor: pointer;
		font-weight: 700;
		padding: var(--abstand-3) 0;
	}
</style>
