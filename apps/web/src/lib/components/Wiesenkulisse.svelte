<!--
	Kulisse der Familienseiten (Durchsicht 15.11.): Die Startseite hat die
	Lagerlandschaft, die Leitung ihr Dorf am Abend. Alle anderen Seiten standen
	auf leerem Grund, kurze Seiten (Übersichten, Meine Kinder, Abenteuer-Pass)
	wirkten dadurch kahl. Hier steht der Lagerplatz am Tag als blasse Szene auf
	der Hügelkante der Fußzeile: Hügel, Wald, Zelt, Wegweiser, Wimpelkette,
	Drachen. Reine Dekoration, ohne Bewegung.

	Anders als das Dorf der Leitung klebt sie nicht am Fenster, sondern gehört
	zur Fußzeile (`Fusszeile szene`): So ist sie auch am Handy zu sehen, wo die
	Fußzeile den unteren Fensterrand füllt, und liegt nie mitten hinter einer
	langen Liste. Auf kurzen Seiten füllt sie die freie Fläche, auf langen
	schließt sie die Seite ab. Sie steht im Fluss und hat ihren eigenen Platz.

	Am Handy zeigt der Ausschnitt nur die Mitte (etwa x 420 bis 1020), darum
	stehen Zelt, Wegweiser und Wimpel dort.
-->
<div class="kulisse" aria-hidden="true">
	<svg viewBox="0 96 1440 176" preserveAspectRatio="xMidYMax slice">
		<!-- ferne Hügel mit Waldsaum -->
		<path class="fern" d="M0 204c180-46 360-40 540-14s360-50 560-22 240 30 340-4v136H0Z" />
		<path
			class="wald-fern"
			d="m96 200 11-28 11 28zM122 202l9-22 9 22zM150 198l12-32 12 32zM610 196l11-28 11 28zM638 198l9-22 9 22zM1016 172l12-30 12 30zM1046 174l9-22 9 22zM1074 170l13-34 13 34zM1296 186l11-28 11 28zM1324 188l9-22 9 22z"
		/>
		<!-- mittlerer Hügel -->
		<path class="mitte" d="M0 230c220-30 460-10 700-2s500-34 740-8v80H0Z" />

		<!-- Drachen am Himmel, die Schnur führt zur Wiese -->
		<path class="schnur" d="M1002 150c-6 34-30 60-44 92" />
		<path class="drachen-a" d="m1002 112 16 20-16 20-16-20z" />
		<path class="drachen-b" d="m1002 112 16 20h-32z" />
		<path class="schleife" d="m996 168 8 3-8 3zM988 186l8 3-8 3z" />

		<!-- Bäume -->
		<g class="wald">
			<circle cx="352" cy="218" r="22" />
			<circle cx="924" cy="214" r="24" />
			<circle cx="1104" cy="220" r="18" />
			<path d="M350 236h4v14h-4zM922 234h4v14h-4zM1102 234h4v12h-4z" />
		</g>
		<path
			class="tannen"
			d="m250 246 16-46 16 46zM286 250l12-34 12 34zM1140 240l15-44 15 44zM1174 244l11-32 11 32zM1378 240l14-40 14 40z"
		/>

		<!-- Wimpelkette zwischen zwei Stangen -->
		<path class="stange" d="M436 250v-56M566 250v-52" />
		<path class="leine" d="M436 196q64 28 130 4" />
		<path class="wimpel-a" d="m450 203 10 0-5 11zM489 211l10 0-5 11zM528 209l10 0-5 11z" />
		<path class="wimpel-b" d="m470 208 10 0-5 11zM509 211l10 0-5 11z" />
		<path class="wimpel-c" d="m548 204 10 0-5 11z" />

		<!-- Wegweiser -->
		<path class="stange" d="M610 252v-40" />
		<path class="schild" d="M598 216h24l7 5-7 5h-24zM622 230h-22l-7 5 7 5h22z" />

		<!-- Zelt mit Fahne -->
		<path class="zelt" d="m686 250 58-62 58 62z" />
		<path class="zelt-schatten" d="m744 188 58 62h-30z" />
		<path class="zelt-tuer" d="m732 250 12-36 12 36z" />
		<path class="stange" d="M744 188v-18" />
		<path class="fahne" d="m744 170 17 5-17 5z" />

		<!-- Feuerstelle und Ball -->
		<path class="holz" d="m838 254 24-8M838 246l24 8" />
		<path class="flamme" d="M850 250c-9-8-3-15 0-22 4 7 10 13 0 22Z" />
		<circle class="ball" cx="884" cy="262" r="7" />

		<!-- kleines Zelt rechts, Zaun links -->
		<path class="zelt" d="m1216 252 36-40 36 40z" />
		<path class="zelt-schatten" d="m1252 212 36 40h-19z" />
		<path
			class="zaun"
			d="M100 262v-14M124 262v-14M148 263v-14M172 263v-14M92 252l90 3M92 258l90 3"
		/>

		<!-- Wiese vorn mit Weg -->
		<path class="vorne" d="M0 262c300-16 720 10 1440-10v48H0Z" />
		<path class="weg" d="M588 300c16-20 28-32 26-44h14c8 14-2 28-8 44Z" />
		<path
			class="gras"
			d="M300 268l3-9 3 9M420 272l3-9 3 9M700 270l3-9 3 9M940 272l3-9 3 9M1090 268l3-9 3 9M1330 266l3-9 3 9"
		/>
	</svg>
</div>

<style>
	/*
	 * Im Fluss, nicht über dem Inhalt: Die Szene hat ihren eigenen Platz über
	 * der Hügelkante, so steht nie Text auf Zelt oder Wimpeln.
	 */
	.kulisse {
		position: relative;
		z-index: -1;
		height: 96px;
		/* Die Szene steht auf der Hügelkante: Ihr Fuß verschwindet hinter dem Hügel. */
		margin-bottom: -28px;
		pointer-events: none;
		/* Nach oben weich in den Seitengrund auslaufen. */
		mask-image: linear-gradient(to bottom, transparent 0, #000 30%);
	}
	@media (min-width: 960px) {
		.kulisse {
			height: 160px;
		}
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	/* Blasse Töne nah am Seitengrund: Text und Karten darüber bleiben klar lesbar. */
	.fern {
		fill: #e8f1e9;
	}
	.wald-fern {
		fill: #d6e6da;
	}
	.mitte {
		fill: #dcebdc;
	}
	.vorne {
		fill: #cde2cc;
	}
	.weg {
		fill: #e4ead8;
	}
	.wald {
		fill: #bdd8c4;
	}
	.tannen {
		fill: #adcdbb;
	}
	.zelt {
		fill: #f4ecd9;
	}
	.zelt-schatten {
		fill: #e7dabb;
	}
	.zelt-tuer {
		fill: #a9c8c5;
	}
	.fahne,
	.wimpel-a,
	.drachen-b {
		fill: #f6dc96;
	}
	.wimpel-b,
	.drachen-a,
	.ball {
		fill: #f1c4b3;
	}
	.wimpel-c,
	.schleife {
		fill: #b5d8dc;
	}
	.schild {
		fill: #dcc9a2;
	}
	.flamme {
		fill: #f3c98f;
	}
	.stange,
	.leine,
	.schnur,
	.holz,
	.zaun,
	.gras {
		fill: none;
		stroke: #c3b594;
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.leine,
	.schnur {
		stroke-width: 1.5;
	}
	.zaun {
		stroke: #bdd8c4;
		stroke-width: 2.5;
	}
	.gras {
		stroke: #b4d4b6;
		stroke-width: 2;
	}
	@media print {
		.kulisse {
			display: none;
		}
	}
</style>
