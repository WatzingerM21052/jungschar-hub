<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	/*
	 * Gemeinsamer Kreis von `KindMarke` und `Namensmarke` (D1, Spez. §2.3):
	 * Anfangsbuchstabe in Weiß auf einer dunklen Farbe (≥ 4,5:1) oder ein Foto.
	 * Wer ein Foto übergibt, hat die Einwilligung geprüft (Prüfliste F5); der
	 * Kreis zeigt es nur. Das Foto ist Dekoration, der Name steht daneben.
	 */
	let {
		zeichen,
		farbe,
		groesse,
		klasse,
		foto,
		...rest
	}: HTMLAttributes<HTMLSpanElement> & {
		zeichen: string;
		farbe: string;
		groesse: number;
		klasse?: string;
		foto?: string;
	} = $props();
</script>

<span class={['kreis', klasse]} style="--farbe: {farbe}; --groesse: {groesse}px" {...rest}
	>{#if foto}<img src={foto} alt="" />{:else}{zeichen}{/if}</span
>

<style>
	.kreis {
		width: var(--groesse);
		height: var(--groesse);
		flex-shrink: 0;
		border-radius: 50%;
		overflow: hidden;
		background: var(--farbe);
		color: var(--akzent-text);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-size: calc(var(--groesse) * 0.5);
		font-weight: 700;
		line-height: 1;
	}
	/*
	 * Dunkel (Runde 7.12.): Weiße Initiale braucht eine tiefe Farbe. Helle
	 * Farbrollen werden hier auf ihre tiefe Fassung gelegt (`--farbe` wird an
	 * diesem Element aufgelöst und nimmt sie mit).
	 */
	:global(:root[data-modus='dunkel']) .kreis {
		--akzent: var(--akzent-tief);
		--erfolg: #2e6b32;
		--farbe-ocker-dunkel: #6e5226;
		color: #ffffff;
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
</style>
