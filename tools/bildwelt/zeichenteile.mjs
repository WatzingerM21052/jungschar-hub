// Gemeinsame Teile der gezeichneten Orte: Verlauf, Tanne, Laubbaum, Wolke.
import { r1 } from "./landschaft-kit.mjs";

export const verlauf = (id, a, b) =>
  `<linearGradient id="${id}" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

export const tanne = (x, y, h, f = "#3f7a62") =>
  `<path d="M${x} ${y - h}l${r1(h * 0.2)} ${r1(h * 0.4)}h${r1(-h * 0.08)}l${r1(h * 0.16)} ${r1(h * 0.3)}h${r1(-h * 0.08)}l${r1(h * 0.14)} ${r1(h * 0.24)}h${r1(-h * 0.68)}l${r1(h * 0.14)} ${r1(-h * 0.24)}h${r1(-h * 0.08)}l${r1(h * 0.16)} ${r1(-h * 0.3)}h${r1(-h * 0.08)}z" fill="${f}"/><path d="M${x} ${y - h}l${r1(h * 0.2)} ${r1(h * 0.4)}h${r1(-h * 0.08)}l${r1(h * 0.16)} ${r1(h * 0.3)}h${r1(-h * 0.28)}z" fill="#fff" opacity=".12"/><path d="M${x} ${r1(y - h * 0.07)}v${r1(h * 0.09)}" stroke="#6b4c2c" stroke-width="${r1(h * 0.07)}"/>`;

export const baum = (x, y, g) =>
  `<g transform="translate(${x} ${y}) scale(${g})"><path d="M-3 0l1-26h4l1 26z" fill="#7a5636"/><path d="M0-58c11-3 19 5 18 12 9 3 9 16 0 18-4 8-13 7-18 3-6 5-15 4-18-3-9-2-9-15 0-18-1-8 8-15 18-12z" fill="#5b9a55"/><path d="M-4-55c-8 1-13 6-12 12-8 3-8 13-1 16 0-9 4-13 9-15 0-6 2-10 4-13z" fill="#8cc06e" opacity=".8"/><path d="M12-48q8 3 7 9M-12-36q3-5 8-5M2-46q5-3 9 0M4-32q5-3 9 0" stroke="#a6d184" stroke-width="1.6" stroke-linecap="round" fill="none"/></g>`;

export const wolke = (x, y, g) =>
  `<path transform="translate(${x} ${y}) scale(${g})" d="M-22 6q-7 0-7-6t8-6q2-9 11-9 8 0 10 7 3-3 8-2 7 1 7 8 7 1 6 5 0 3-5 3z" fill="#fff" opacity=".9"/>`;
