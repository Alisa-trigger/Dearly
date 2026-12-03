/** Hand-drawn pieces for the board. All original artwork. */

const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const ICONS = {
  today: "M4 11.5 12 5l8 6.5M6.5 10v9h11v-9M10 19v-5h4v5",
  diary: "M6 4h11a1 1 0 0 1 1 1v15H7a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1ZM5 17.5A2 2 0 0 1 7 16h11M9 8h5",
  us: "M12 19s-7-4.4-7-9.4A3.6 3.6 0 0 1 12 7a3.6 3.6 0 0 1 7 2.6c0 5-7 9.4-7 9.4Z",
  plans: "M5 6h14v13H5zM5 10h14M9 4v4M15 4v4M9 14.5l2 2 4-4",
  companion: "M12 5c4.4 0 7 3 7 7.5S16 19 12 19s-7-2-7-6.5S7.6 5 12 5ZM9.5 11.5v.1M14.5 11.5v.1M10 15q2 1.4 4 0M12 5V3",
  dots: "M6 12h.01M12 12h.01M18 12h.01",
  pointer: "M6 4l13 6.5-5.6 1.7L11 18z",
  pen: "M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16zM14 7l3 3",
  undo: "M9 7 4 11.5 9 16M4.5 11.5H14a5 5 0 0 1 0 10h-2",
  trash: "M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13",
} as const;

export function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...line}>
      <path d={ICONS[name]} />
    </svg>
  );
}

// Pixel stickers in nude pastels. Each letter is one pixel; a dot is empty.
const PALETTE: Record<string, string> = {
  o: "#8f6a62", // cocoa outline
  p: "#e8b4ad", // dusty rose
  q: "#d69a94", // deeper rose
  y: "#f2d9a8", // butter
  c: "#f5e3d3", // cream
  m: "#e3c3a8", // latte
  b: "#c99f83", // caramel
  s: "#cdbfd6", // mauve
  w: "#d9cbc4", // steam
  g: "#a9b89a", // sage
};

const SPRITES = {
  flower: [
    "............",
    "..o..oo..o..",
    ".opooppoopo.",
    ".opppppppqo.",
    ".opppppppqo.",
    ".opppppppqo.",
    "..oppppqqo..",
    "...oooooo...",
    ".....gg.....",
    "..gg.gg.gg..",
    "...gggggg...",
    ".....gg.....",
  ],
  cup: [
    "....w..w....",
    "...w..w.....",
    "....w..w....",
    "............",
    ".oooooooo...",
    ".occccccooo.",
    ".ommmmmmo.o.",
    ".ommpmpmo.o.",
    ".ommmpmmooo.",
    "..ommmmo....",
    "ooooooooooo.",
    ".ooooooooo..",
  ],
  bread: [
    "............",
    "....oooo....",
    "..ooccccoo..",
    ".occmccmcco.",
    "ocmccccccmco",
    "occccmccccco",
    "ommccccccmmo",
    "ommmmmmmmmmo",
    "obbbbbbbbbbo",
    ".obbbbbbbbo.",
    "..oooooooo..",
    "............",
  ],
  cat: [
    ".oo......oo.",
    ".omo....omo.",
    ".ommoooommo.",
    ".ommmmmmmmo.",
    "ommmmmmmmmmo",
    "ommommmmommo",
    "ommommmmommo",
    "opmmmppmmmpo",
    "ommmommommmo",
    ".ommmoommmo.",
    "..oooooooo..",
    "............",
  ],
  moon: [
    "....oooo....",
    "..ooyyo.....",
    ".oyyyo......",
    ".oyyo....w..",
    "oyyyo.......",
    "oyyyo.......",
    "oyyyyo......",
    "oyyyyyoo...o",
    ".oyyyyyyooyo",
    ".oyyyyyyyyo.",
    "..ooyyyyoo..",
    "....oooo....",
  ],
  bag: [
    "....oooo....",
    "...o....o...",
    "...o....o...",
    ".oooooooooo.",
    ".osssssssso.",
    ".osssssssso.",
    ".ossppsppso.",
    ".osppppppso.",
    ".osspppppso.",
    ".ossspppsso.",
    ".osssspssso.",
    ".oooooooooo.",
  ],
  heart: [
    "............",
    "..ooo..ooo..",
    ".opppoopppo.",
    "opwppppppppo",
    "opwppppppppo",
    "oppppppppppo",
    ".opppppppqo.",
    "..oppppqqo..",
    "...opqqqo...",
    "....oqqo....",
    ".....oo.....",
    "............",
  ],
} as const;

export type StickerName = keyof typeof SPRITES;

export function Sticker({ kind }: { kind: StickerName }) {
  return (
    <svg viewBox="-1 -1 14 14" shapeRendering="crispEdges" aria-hidden="true">
      {SPRITES[kind].flatMap((row, y) =>
        [...row].map((cell, x) => (cell === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={PALETTE[cell]} />)),
      )}
    </svg>
  );
}
