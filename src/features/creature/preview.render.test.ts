import { writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { it } from "vitest";
import { Creature } from "./creature";
import { EXPRESSIONS, SPECIES } from "./parts";
import { defaultConfig } from "./schema";

// Renders a contact sheet to the folder in ART_OUT, only when asked. Not part of the normal run.
it.skipIf(!process.env.ART_OUT)("renders a contact sheet", () => {
  const cell = (el: unknown, caption: string) => `<figure style="margin:8px;text-align:center;font:12px sans-serif">${renderToStaticMarkup(el as never)}<figcaption>${caption}</figcaption></figure>`;
  const rows = SPECIES.map((s) => `<div style="display:flex;flex-wrap:wrap">${EXPRESSIONS.map((x) => cell(createElement(Creature, { config: defaultConfig(s.id), species: s.id, expression: x, size: 120 }), `${s.id} ${x}`)).join("")}</div>`).join("");
  const dressed = defaultConfig("kitten"); dressed.hat = "wizard"; dressed.glasses = "round"; dressed.neck = "bow"; dressed.marking = "spots";
  const dressed2 = defaultConfig("chick"); dressed2.hat = "crown"; dressed2.neck = "scarf"; dressed2.eyes = "sparkle";
  const dressed3 = defaultConfig("bear"); dressed3.hat = "beanie"; dressed3.glasses = "sunglasses"; dressed3.marking = "belly";
  const dressed4 = defaultConfig("dragon"); dressed4.hat = "party"; dressed4.neck = "bell"; dressed4.marking = "stripes";
  const extra = `<div style="display:flex">${[["kitten", dressed], ["chick", dressed2], ["bear", dressed3], ["dragon", dressed4]].map(([s, c]) => cell(createElement(Creature, { config: c as never, species: s as string, expression: "happy", size: 180 }), `${s} dressed`)).join("")}</div>`;
  writeFileSync(`${process.env.ART_OUT}/sheet.html`, `<body style="background:#fffaf1;margin:12px">${rows}${extra}</body>`);
});
