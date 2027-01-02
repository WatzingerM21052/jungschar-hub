<script module lang="ts">
	export type KontoAktion =
		| 'rollen'
		| 'rechte'
		| 'link'
		| 'loeschen'
		| 'admin'
		| 'admin-weg'
		| 'ursprung'
		| 'abgeben'
		| 'uebergabe'
		| 'uebergabe-bestaetigen';
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import Bestaetigen from '#lib/components/konto/Bestaetigen.svelte';
	import Feld from '#lib/components/Feld.svelte';
	import Knopf from '#lib/components/Knopf.svelte';
	import QrCode from '#lib/components/QrCode.svelte';
	import { kopieren } from '#lib/kopieren.ts';
	import { melden } from '#lib/meldung.svelte.ts';
	import { server } from '#lib/testraum/abgleich.svelte.ts';
	import {
		adminSetzen,
		einladungsLink,
		istAdmin,
		kontoEntfernen,
		passwortLink,
		rechteEntziehen,
		ROLLE_TEXT,
		rollenSetzen,
		ursprungAbgeben,
		ursprungWeitergeben,
		type Konto,
		type Uebersicht,
		type UrsprungModus
	} from '#lib/testraum/einladungen.ts';
	import { RECHTE_ECHT } from '#lib/echt/rechte.ts';
	import RechteSchalter, { entzogenAus, erlaubtAus } from './RechteSchalter.svelte';
	import { nachweiseHolen, type Beweis, type Nachweise } from '#lib/testraum/konto.ts';
	import { uebergabeBeantragen, uebergabeBestaetigen } from '#lib/testraum/uebergabe.ts';
	import { ENTWURF_TAGE, FRIST_TAGE } from '#lib/verwaltung/uebergabe.ts';
	import { kontoLaden } from '#lib/testraum/kontoStand.svelte.ts';
	import type { Aktion } from '#lib/testraum/passkeys.ts';

	/*
	 * Alles, was die Verwaltung an einem fremden Konto ändert. Jede Aktion braucht
	 * eine eigene Bestätigung (Entscheidung 0012), wer was darf, prüft der Server.
	 */
	let { daten, laden }: { daten: Uebersicht; laden: () => Promise<void> } = $props();

	const TITEL: Record<KontoAktion, string> = {
		rollen: 'Rollen und Gruppen',
		rechte: 'Rechte einschränken',
		link: 'Link für ein neues Passwort',
		loeschen: 'Konto löschen',
		admin: 'Zum Admin machen',
		'admin-weg': 'Admin-Rechte nehmen',
		ursprung: 'Ursprungs-Rolle weitergeben',
		abgeben: 'Ursprungs-Rolle abgeben',
		uebergabe: 'Als Admin vorschlagen',
		'uebergabe-bestaetigen': 'Übergabe bestätigen'
	};
	const KNOPF: Record<KontoAktion, string> = {
		rollen: 'Speichern',
		rechte: 'Speichern',
		link: 'Link erstellen',
		loeschen: 'Löschen',
		admin: 'Zum Admin machen',
		'admin-weg': 'Rechte nehmen',
		ursprung: 'Weitergeben',
		abgeben: 'Abgeben',
		uebergabe: 'Beantragen',
		'uebergabe-bestaetigen': 'Bestätigen'
	};
	const AKTION: Record<KontoAktion, Aktion> = {
		rollen: 'rollen-setzen',
		rechte: 'rechte-setzen',
		link: 'passwort-link',
		loeschen: 'konto-loeschen',
		admin: 'admin-rolle',
		'admin-weg': 'admin-rolle',
		ursprung: 'ursprung',
		abgeben: 'ursprung',
		uebergabe: 'uebergabe',
		'uebergabe-bestaetigen': 'uebergabe'
	};
	const GEFAHR: readonly KontoAktion[] = ['loeschen', 'admin-weg', 'abgeben'];

	let ziel = $state<Konto>();
	let was = $state<KontoAktion>('rollen');
	let beschaeftigt = $state(false);
	let dialog = $state<HTMLDialogElement>();
	let bestaetigung = $state<Bestaetigen>();
	let nachweise = $state<Nachweise | null>(null);
	let neuerLink = $state<{ link: string; bis: number }>();
	const zeit = (ms: number) =>
		new Date(ms).toLocaleString('de-AT', {
			day: 'numeric',
			month: 'long',
			hour: '2-digit',
			minute: '2-digit'
		});

	let verantwortlich = $state(false);
	let minis = $state(false);
	let leitet = $state<string[]>([]);
	let erlaubt = $state(erlaubtAus());

	const ichName = $derived(daten.konten.find((k) => k.ich)?.name ?? '');
	let eigenerName = $state('');
	let zielName = $state('');
	let modus = $state<UrsprungModus>();
	let versucht = $state(false);
	const ursprungFehler = $derived.by(() => {
		if (!versucht || was !== 'ursprung' || !ziel) return {};
		const passt = (eingabe: string, name: string) =>
			eingabe.trim() === name ? undefined : `Bitte tippe genau „${name}“ ein.`;
		return {
			ich: passt(eigenerName, ichName),
			ziel: passt(zielName, ziel.name),
			modus: modus ? undefined : 'Bitte wähle eine Möglichkeit.'
		};
	});

	/** Nur beim Bestätigen einer Übergabe: um welchen Antrag es geht. */
	let antrag = '';
	export async function oeffnen(k: Konto, w: KontoAktion, antragId = '') {
		if (beschaeftigt) return;
		beschaeftigt = true;
		nachweise = await nachweiseHolen();
		beschaeftigt = false;
		if (!nachweise) {
			melden('Das geht gerade nicht. Prüfe deine Verbindung oder logg dich neu ein.');
			return;
		}
		verantwortlich = k.rollen.some((r) => r.art === 'verantwortlich');
		minis = k.rollen.some((r) => r.art === 'minis');
		leitet = k.rollen.filter((r) => r.art === 'gl').map((r) => r.gruppe);
		erlaubt = erlaubtAus(k.entzogen);
		eigenerName = zielName = '';
		modus = undefined;
		versucht = false;
		ziel = k;
		was = w;
		antrag = antragId;
		dialog?.showModal();
	}

	const senden = (k: Konto, email: string, beweis: Beweis) => {
		switch (was) {
			case 'rollen':
				return rollenSetzen(
					k.id,
					[
						...(verantwortlich ? [{ art: 'verantwortlich' as const, gruppe: '' }] : []),
						...(minis ? [{ art: 'minis' as const, gruppe: '' }] : []),
						...leitet.map((gruppe) => ({ art: 'gl' as const, gruppe }))
					],
					email,
					beweis
				);
			case 'rechte':
				return rechteEntziehen(k.id, entzogenAus(erlaubt), email, beweis);
			case 'ursprung':
				return ursprungWeitergeben(k.id, modus!, email, beweis);
			case 'abgeben':
				return ursprungAbgeben(email, beweis);
			case 'uebergabe':
				return uebergabeBeantragen(k.id, email, beweis);
			case 'uebergabe-bestaetigen':
				return uebergabeBestaetigen(antrag, email, beweis);
			case 'loeschen':
				return kontoEntfernen(k.id, email, beweis);
			default:
				return adminSetzen(k.id, was === 'admin', email, beweis);
		}
	};
	const erfolg = (name: string): string =>
		({
			rollen: `Rollen von ${name} gespeichert.`,
			rechte: `Rechte von ${name} gespeichert.`,
			link: '',
			loeschen: 'Konto gelöscht.',
			admin: `${name} ist jetzt zusätzlich Admin.`,
			'admin-weg': `${name} ist jetzt Verantwortliche*r.`,
			ursprung:
				modus === 'ersetzen'
					? `${name} ist jetzt Ursprungs-Admin, du bist normaler Admin.`
					: `${name} ist jetzt zusätzlich Ursprungs-Admin.`,
			abgeben: 'Du bist jetzt normaler Admin.',
			uebergabe: 'Beantragt. Jetzt muss eine zweite Person bestätigen.',
			'uebergabe-bestaetigen': 'Bestätigt. Die Admins bekommen Bescheid.'
		})[was];

	async function ausfuehren(ereignis: SubmitEvent) {
		ereignis.preventDefault();
		if (beschaeftigt || !ziel || !server.konto) return;
		versucht = true;
		if (Object.values(ursprungFehler).some(Boolean)) return;
		beschaeftigt = true;
		try {
			const beweis = await bestaetigung?.holen();
			if (!beweis) return;
			if (was === 'link') {
				const e = await passwortLink(ziel.id, server.konto, beweis);
				if (e.art !== 'ok') return bestaetigung?.absage(e);
				const seite = new URL(resolve('/neues-passwort'), location.href).href;
				neuerLink = { link: einladungsLink(seite, e.daten.code), bis: e.daten.bis };
				return;
			}
			const e = await senden(ziel, server.konto, beweis);
			if (e.art !== 'ok') return bestaetigung?.absage(e);
			const text =
				was === 'rollen' && ziel.ich ? 'Deine Gruppen sind gespeichert.' : erfolg(ziel.name);
			const ich = ziel.ich;
			dialog?.close();
			melden(text);
			// Zuerst das eigene Konto: Beim Laden der Gruppen steht dann schon fest, welche mir gehören.
			if (ich) await kontoLaden();
			await laden();
		} finally {
			beschaeftigt = false;
		}
	}
</script>

<dialog
	bind:this={dialog}
	aria-labelledby="t-konto"
	onclose={() => {
		ziel = neuerLink = undefined;
	}}
>
	{#if ziel}
		<form class="blatt" onsubmit={ausfuehren} novalidate>
			<h2 id="t-konto">
				{was === 'rollen' && ziel.ich
					? 'Meine Gruppen'
					: was === 'rechte'
						? `Rechte von ${ziel.name}`
						: TITEL[was]}
			</h2>
			{#if neuerLink}
				<p>
					Schick den Link nur <strong>{ziel.name}</strong> selbst. Er gilt einmal, bis
					{zeit(neuerLink.bis)} Uhr. Du siehst ihn nur jetzt.
				</p>
				<div class="qr mitte"><QrCode text={neuerLink.link} name="QR-Code zum Link" /></div>
				<code>{neuerLink.link}</code>
				<div class="knoepfe">
					<Knopf onclick={() => dialog?.close()}>Fertig</Knopf>
					<Knopf variante="haupt" onclick={() => void kopieren(neuerLink!.link, 'Link kopiert.')}
						>Link kopieren</Knopf
					>
				</div>
			{:else}
				{#if was === 'link'}
					<p>
						Damit setzt <strong>{ziel.name}</strong> das vergessene Passwort selbst neu. Erstell den Link
						nur, wenn die Person sicher selbst gefragt hat. Ein älterer gilt dann nicht mehr.
					</p>
				{:else if was === 'admin'}
					<p>
						<strong>{ziel.name}</strong> wird zusätzlich Admin und sieht alles. Zurücknehmen können das
						nur Ursprungs-Admins.
					</p>
				{:else if was === 'admin-weg'}
					<p>
						<strong>{ziel.name}</strong> ist danach nicht mehr Admin, sondern Verantwortliche*r und sieht
						weiter alle Gruppen.
					</p>
				{:else if was === 'abgeben'}
					<p>
						Du bist danach normaler Admin. Die anderen Ursprungs-Admins können dir dann die
						Admin-Rechte nehmen.
					</p>
				{:else if was === 'ursprung'}
					<p>
						<strong>{ziel.name}</strong> wird Ursprungs-Admin. Zur Sicherheit tippst du beide Namen ein.
					</p>
					<Feld id="u-ich" label="Dein Name: {ichName}" pflicht fehler={ursprungFehler.ich}>
						{#snippet children(a)}
							<input {...a} type="text" autocomplete="off" bind:value={eigenerName} />
						{/snippet}
					</Feld>
					<Feld
						id="u-ziel"
						label="Name der Zielperson: {ziel.name}"
						pflicht
						fehler={ursprungFehler.ziel}
					>
						{#snippet children(a)}
							<input {...a} type="text" autocomplete="off" bind:value={zielName} />
						{/snippet}
					</Feld>
					<fieldset aria-describedby={ursprungFehler.modus ? 'u-modus-fehler' : undefined}>
						<legend>Wie soll es weitergehen?</legend>
						<label class="haken">
							<input type="radio" name="u-modus" value="zusaetzlich" bind:group={modus} />
							<span>Zusätzlich: Ihr seid dann beide Ursprungs-Admin.</span>
						</label>
						<label class="haken">
							<input type="radio" name="u-modus" value="ersetzen" bind:group={modus} />
							<span
								>Mich ersetzen: Du bist danach normaler Admin, und {ziel.name} kann dir die Rechte nehmen.</span
							>
						</label>
						{#if ursprungFehler.modus}<p class="fehler" id="u-modus-fehler">
								{ursprungFehler.modus}
							</p>{/if}
					</fieldset>
				{:else if was === 'rechte'}
					<div class="rechte">
						<RechteSchalter
							bind:erlaubt
							rechte={RECHTE_ECHT}
							folgen={!erlaubt.aufnehmen && !ziel.entzogen?.includes('aufnehmen')
								? { aufnehmen: 'Offene Einladungen und Codes werden ungültig.' }
								: {}}
						/>
					</div>
				{:else if was === 'rollen'}
					<fieldset>
						<legend>Rollen</legend>
						{#if daten.admin && !ziel.ich}
							<label class="haken">
								<input type="checkbox" bind:checked={verantwortlich} />
								<span>{ROLLE_TEXT.verantwortlich}</span>
							</label>
						{/if}
						<label class="haken">
							<input type="checkbox" bind:checked={minis} />
							<span>{ROLLE_TEXT.minis}</span>
						</label>
					</fieldset>
					{#if daten.gruppen.length}
						<fieldset>
							<legend>Leitet die Gruppen</legend>
							{#each daten.gruppen as g (g.id)}
								<label class="haken">
									<input type="checkbox" value={g.id} bind:group={leitet} />
									<span>{g.name}</span>
								</label>
							{/each}
						</fieldset>
					{/if}
					{#if !verantwortlich && !minis && !leitet.length && !istAdmin(ziel)}
						<p class="hinweis">
							Ohne Rolle sieht {ziel.name} keine fremden Kinder mehr und kommt nicht mehr in den Leitungsraum.{daten.admin
								? ''
								: ' Wieder dazunehmen kann nur ein Admin.'}
						</p>
					{/if}
				{:else if was === 'uebergabe'}
					<p>
						<strong>{ziel.name}</strong> soll zusätzlich Admin werden. Eine zweite verantwortliche
						Person muss das in {ENTWURF_TAGE} Tagen bestätigen, danach kann jeder Admin {FRIST_TAGE} Tage
						lang widersprechen.
					</p>
				{:else if was === 'uebergabe-bestaetigen'}
					<p>
						Widerspricht in {FRIST_TAGE} Tagen kein Admin, ist <strong>{ziel.name}</strong> zusätzlich
						Admin und sieht alle Kinder und Konten.
					</p>
				{:else}
					<p>
						Das Konto von <strong>{ziel.name}</strong> wird endgültig gelöscht und auf allen Geräten ausgeloggt.
						Zum Zurückkommen braucht es eine neue Einladung.
					</p>
				{/if}
				<Bestaetigen
					bind:this={bestaetigung}
					email={server.konto ?? ''}
					aktion={AKTION[was]}
					passkeys={nachweise?.passkeys}
					mitCode={nachweise?.aktiv}
				/>
				<div class="knoepfe">
					<Knopf onclick={() => dialog?.close()}>Abbrechen</Knopf>
					<Knopf
						variante={GEFAHR.includes(was) ? 'gefahr' : 'haupt'}
						type="submit"
						disabled={beschaeftigt}>{beschaeftigt ? 'Einen Moment …' : KNOPF[was]}</Knopf
					>
				</div>
			{/if}
		</form>
	{/if}
</dialog>

<style>
	h2 {
		margin: 0;
		font-family: var(--schrift-anzeige);
		font-weight: 400;
		font-size: var(--text-h2);
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	p {
		margin: 0;
		line-height: 1.5;
	}
	.fehler {
		color: var(--warnung);
		font-weight: 700;
	}
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: var(--abstand-2);
	}
	.qr {
		flex: none;
		width: 180px;
	}
	.mitte {
		align-self: center;
	}
	code {
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
		overflow-wrap: anywhere;
		user-select: all;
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
		box-sizing: border-box;
		padding: var(--abstand-5);
	}
	.blatt .knoepfe {
		align-self: flex-end;
	}
	form {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--abstand-3);
	}
	form :global(.feld) {
		width: 100%;
	}
	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: none;
	}
	legend {
		padding: 0;
		font-weight: 700;
		font-size: var(--text-mittel);
	}
	.rechte {
		width: 100%;
	}
	.haken {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		overflow-wrap: anywhere;
	}
	.haken input {
		flex: none;
		width: 22px;
		height: 22px;
		accent-color: var(--akzent);
	}
	.hinweis {
		padding: var(--abstand-2) var(--abstand-3);
		border-radius: var(--radius-mittel);
		background: var(--warnung-flaeche);
		color: var(--warnung);
		font-weight: 700;
	}
</style>
