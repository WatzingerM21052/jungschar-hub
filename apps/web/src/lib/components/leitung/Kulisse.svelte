<!--
	Kulisse der Leitungsseiten (Feinschliff 13./14.11.): Familien sehen auf ihrer
	Startseite die Lagerlandschaft, die Leitung bekommt ihren Arbeitsort, das
	Dorf mit Pfarrkirche und Pfarrheim am Abend. Mehrere Ebenen (Berge, Hügel,
	Ort, Wiese) geben Tiefe, die Fenster leuchten warm. Reine Dekoration hinter
	dem Inhalt: blass genug, dass Text darüber lesbar bleibt, fest am Fenster,
	ohne Bewegung.
-->
<div class="kulisse" aria-hidden="true">
	<svg viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice">
		<defs>
			<radialGradient id="kulisse-schein" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0" stop-color="#f6e3ad" stop-opacity="0.55" />
				<stop offset="1" stop-color="#f6e3ad" stop-opacity="0" />
			</radialGradient>
		</defs>
		<!-- Abendsonne hinter den Bergen -->
		<circle cx="1210" cy="150" r="150" fill="url(#kulisse-schein)" />
		<circle class="sonne" cx="1210" cy="150" r="30" />
		<!-- ferne Berge -->
		<path
			class="berge"
			d="M0 190 120 132l70 34 110-74 96 62 84-40 130 70 110-52 100 44 120-70 110 62 96-44 120 58 174-78v236H0Z"
		/>
		<!-- ferne Hügel mit Waldsaum -->
		<path class="fern" d="M0 204c200-40 380-30 560-10s340-42 540-16 240 26 340-6v124H0Z" />
		<g class="wald-fern">
			<path
				d="m60 214 12-30 12 30zM88 216l10-24 10 24zM118 212l13-34 13 34zM300 204l12-30 12 30zM330 206l10-24 10 24zM1290 196l13-32 13 32zM1322 200l10-24 10 24zM1352 194l14-36 14 36zM560 214l11-28 11 28zM590 216l9-22 9 22z"
			/>
		</g>
		<!-- naher Hügel -->
		<path class="nah" d="M0 236c240-34 480-16 720-6s480-30 720-4v74H0Z" />

		<!-- Häuser links -->
		<g class="bau">
			<path d="M196 236v-26h56v26zM190 210l34-18 34 18zM268 240v-22h44v22zM263 218l27-15 27 15z" />
		</g>
		<path
			class="fenster"
			d="M206 216h10v10h-10zM230 216h10v10h-10zM278 224h9v9h-9zM295 224h9v9h-9z"
		/>

		<!-- Pfarrheim -->
		<g class="bau">
			<path d="M600 232v-40h150v40zM590 192l85-30 85 30z" />
			<path d="M724 170v-18h10v22z" />
		</g>
		<path
			class="fenster"
			d="M616 202h16v14h-16zM644 202h16v14h-16zM700 202h16v14h-16zM728 202h12v14h-12zM668 176h14v10h-14z"
		/>
		<path class="tuer" d="M672 206h16v26h-16z" />

		<!-- Pfarrkirche mit Zwiebelturm -->
		<g class="bau">
			<path d="M860 228V120h36v108z" />
			<path d="M856 120c0-12 8-16 14-22 4-4 6-9 8-18 2 9 4 14 8 18 6 6 14 10 14 22z" />
			<path d="M896 228v-58h110v58zM888 170l63-34 63 34z" />
			<path d="M1006 228v-40h34v40zM1002 188l21-14 21 14z" />
		</g>
		<path class="kreuz" d="M878 80V62M871 68h14" />
		<circle class="uhr" cx="878" cy="140" r="7" />
		<path
			class="fenster"
			d="M872 160h12v20h-12zM914 186q6-10 12 0v24h-12zM944 186q6-10 12 0v24h-12zM974 186q6-10 12 0v24h-12zM1016 198h12v14h-12z"
		/>

		<!-- Häuser rechts -->
		<g class="bau">
			<path
				d="M1120 232v-24h52v24zM1114 208l32-17 32 17zM1190 236v-20h40v20zM1185 216l25-14 25 14z"
			/>
		</g>
		<path
			class="fenster"
			d="M1130 214h10v10h-10zM1152 214h10v10h-10zM1200 222h8v8h-8zM1214 222h8v8h-8z"
		/>

		<!-- Bäume im Ort -->
		<g class="wald">
			<circle cx="150" cy="222" r="20" />
			<circle cx="352" cy="226" r="16" />
			<circle cx="556" cy="214" r="22" />
			<circle cx="790" cy="216" r="20" />
			<circle cx="818" cy="224" r="14" />
			<circle cx="1076" cy="214" r="22" />
			<circle cx="1262" cy="222" r="18" />
			<path
				d="M148 236h4v12h-4zM350 238h4v10h-4zM554 230h4v14h-4zM788 232h4v12h-4zM1074 230h4v14h-4zM1260 236h4v10h-4z"
			/>
			<path d="m430 240 14-40 14 40zM462 244l11-30 11 30zM1340 236l15-42 15 42z" />
		</g>

		<!-- Zaun und Weg im Vordergrund -->
		<path class="vorne" d="M0 262c300-18 700 12 1440-12v50H0Z" />
		<path class="weg" d="M640 300c20-22 46-34 44-48h20c6 16-10 30-18 48Z" />
		<path
			class="zaun"
			d="M380 262v-14M404 262v-14M428 263v-14M452 263v-14M476 264v-14M372 252l112 3M372 258l112 3M940 262v-14M964 262v-14M988 261v-14M1012 261v-14M1036 260v-14M932 254l112-3M932 260l112-3"
		/>
	</svg>
</div>

<style>
	.kulisse {
		position: fixed;
		z-index: -1;
		left: var(--leiste-breite, 0px);
		right: 0;
		/* Am Handy über der unteren Leiste. */
		bottom: calc(56px + env(safe-area-inset-bottom, 0px));
		height: 170px;
		pointer-events: none;
		/* Nach oben weich in den Seitengrund auslaufen. */
		mask-image: linear-gradient(to bottom, transparent 0, #000 34%);
	}
	@media (min-width: 960px) {
		.kulisse {
			bottom: 0;
			height: 300px;
		}
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	.sonne {
		fill: #f8ebc4;
	}
	.berge {
		fill: #eaf2f1;
	}
	.fern {
		fill: #dfecea;
	}
	.wald-fern {
		fill: #d0e2df;
	}
	.nah {
		fill: #d1e4e1;
	}
	.vorne {
		fill: #c3dbd7;
	}
	.weg {
		fill: #dbe6dd;
	}
	.wald {
		fill: #b4d0cc;
	}
	.bau {
		fill: #a9c8c5;
	}
	.kreuz,
	.zaun {
		fill: none;
		stroke: #a9c8c5;
		stroke-width: 3;
		stroke-linecap: round;
	}
	.zaun {
		stroke: #b4d0cc;
		stroke-width: 2.5;
	}
	.uhr {
		fill: #e9f1ef;
	}
	/* Warmes Licht in den Fenstern: Am Abend wird geplant. */
	.fenster {
		fill: #f6dc96;
	}
	.tuer {
		fill: #93b6b2;
	}
	@media print {
		.kulisse {
			display: none;
		}
	}
</style>
