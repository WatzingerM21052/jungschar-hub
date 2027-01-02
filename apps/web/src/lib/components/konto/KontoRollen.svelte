<script lang="ts">
	import Ladegeruest from '#lib/components/Ladegeruest.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Knopf from '#lib/components/Knopf.svelte';
	import EmailBestaetigen from './EmailBestaetigen.svelte';
	import { LEITUNG, rolleText } from '#lib/testraum/einladungen.ts';
	import { kontoVergessen, server } from '#lib/testraum/abgleich.svelte.ts';
	import { kontoLaden, kontoStand } from '#lib/testraum/kontoStand.svelte.ts';

	/* Rollen des eingeloggten Kontos am Server (Entscheidung 0010), unabhängig von der Testperson. */
	onMount(kontoLaden);
	const k = $derived(kontoStand.wert);
	const leitet = $derived(!!k?.rollen.some((r) => LEITUNG.includes(r.art)));
	const laedtEin = $derived(!!k?.rollen.some((r) => LEITUNG.includes(r.art) && r.art !== 'minis'));
</script>

<div class="rollen">
	{#if k === undefined}
		<span class="leise" role="status"><Ladegeruest zeile /></span>
	{:else if k === null}
		<span class="leise" role="status"
			>Dein Konto lässt sich gerade nicht laden. Prüfe deine Verbindung oder logg dich neu ein.</span
		>
		<Knopf onclick={() => void kontoLaden()}>Noch einmal versuchen</Knopf>
		{#if server.status === 'aus'}
			<Knopf
				onclick={() => {
					kontoVergessen();
					void goto(resolve('/einloggen'));
				}}>Neu einloggen</Knopf
			>
		{/if}
	{:else}
		<div class="inhalt">
			<span class="etikett">{k.name}</span>
			<span class="leise">{k.email}</span>
			{#if k.mail && !k.emailBestaetigt}<span class="marke offen allein">Noch nicht bestätigt</span
				>{/if}
			<ul aria-label="Deine Rollen">
				{#each k.rollen as r (r.art + r.gruppe)}
					<li class="marke">{rolleText(r.art, r.gruppenname)}</li>
				{/each}
				{#each k.kinder as kind (kind.id)}
					<li class="marke">
						{kind.art === 'selbst' ? 'Mitglied' : 'Elternteil von'}
						{kind.vorname}
					</li>
				{/each}
				{#each k.anfragen as a (a.id)}
					<li class="marke offen">
						{a.vorname || rolleText(a.art, '')}, {a.gruppenname}: wartet auf Bestätigung
					</li>
				{/each}
			</ul>
			{#if !k.rollen.length && !k.anfragen.length && !k.kinder.length}
				<span class="leise">Noch keine Rolle.</span>
			{/if}
			{#if leitet && !k.stark}
				<p class="achtung">
					{k.faktor.aktiv
						? 'Deine Leitungsrechte gelten erst, wenn du dich mit Code oder Passkey einloggst.'
						: 'Deine Leitungsrechte gelten erst mit einem Passkey oder zweitem Faktor. Richte einen davon ein. Hast du schon einen Passkey, logg dich damit ein.'}
				</p>
			{/if}
		</div>
		{#if k.mail && !k.emailBestaetigt}<EmailBestaetigen email={k.email} />{/if}
		{#if k.kinder.length || (laedtEin && k.stark)}
			<div class="wege">
				{#if k.kinder.length}
					<a class="weiter" href={resolve('/konto/kinder')}>Daten und Notfallkarte</a>
				{/if}
				{#if laedtEin && k.stark}
					<a class="weiter" href={resolve('/konto/gruppen')}>Gruppen und Kinder</a>
					<a class="weiter" href={resolve('/konto/einladen')}>Einladen und Anfragen</a>
				{/if}
			</div>
		{/if}
	{/if}
</div>

<style>
	.rollen {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--abstand-2) var(--abstand-3);
		width: 100%;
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
		overflow-wrap: anywhere;
	}
	.leise {
		color: var(--text-leise);
		font-size: var(--text-mittel);
		line-height: 1.45;
		overflow-wrap: anywhere;
	}
	ul {
		list-style: none;
		margin: var(--abstand-1) 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-1);
	}
	.marke {
		padding: 1px var(--abstand-2);
		border-radius: var(--radius-pille);
		background: var(--erfolg-flaeche);
		color: var(--text);
		font-size: var(--text-etikett);
		font-weight: 700;
	}
	.allein {
		align-self: flex-start;
	}
	.offen,
	.achtung {
		background: var(--hinweis-flaeche);
		color: var(--hinweis-text);
	}
	.achtung {
		margin: var(--abstand-2) 0 0;
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		font-size: var(--text-mittel);
		line-height: 1.5;
	}
	.wege {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.weiter {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-radius: var(--radius-knopf);
		background: var(--akzent-hell);
		color: var(--akzent-dunkel);
		font-weight: 700;
		text-decoration: none;
	}
</style>
