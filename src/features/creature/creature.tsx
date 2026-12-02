import type { CreatureConfig } from "./schema";
import { SPECIES, type Expression } from "./parts";

/**
 * One drawing for every companion, built from parts: a thick-outlined soft body, then ears,
 * tail, wings, markings, face and accessories chosen by the person. Pure SVG with no state,
 * so it renders on the server, in the creator and in the dock alike.
 */
const SHAPE = { round: { rx: 62, ry: 56, cy: 118 }, egg: { rx: 54, ry: 68, cy: 112 }, squish: { rx: 72, ry: 48, cy: 126 } } as const;
const W = 7; // outline width

type Props = { config: CreatureConfig; species: string; expression?: Expression; animated?: boolean; size?: number; label?: string };

export function Creature({ config, species, expression = "neutral", animated = false, size = 160, label }: Props) {
  const { rx, ry, cy } = SHAPE[config.body];
  const { body, outline, cheeks, accent } = config.colors;
  const nose = (SPECIES.find((s) => s.id === species) ?? SPECIES[0]).nose;
  const top = cy - ry, bottom = cy + ry;
  const ex = rx * 0.42, ey = cy - ry * 0.08; // eye offset and height
  const stroke = { stroke: outline, strokeWidth: W, strokeLinejoin: "round", strokeLinecap: "round" } as const;
  const clip = `clip-${species}-${config.body}`;
  const closed = expression === "happy" || expression === "sleepy" || expression === "sad";

  const eye = (side: -1 | 1) => {
    const x = 100 + side * ex;
    if (expression === "happy") return <path key={side} d={`M${x - 8} ${ey + 3} Q${x} ${ey - 9} ${x + 8} ${ey + 3}`} fill="none" {...stroke} strokeWidth={5} />;
    if (expression === "sleepy") return <path key={side} d={`M${x - 8} ${ey} Q${x} ${ey + 7} ${x + 8} ${ey}`} fill="none" {...stroke} strokeWidth={5} />;
    if (expression === "sad") return <path key={side} d={`M${x - 8} ${ey + 2} Q${x} ${ey - 7} ${x + 8} ${ey + 2}`} fill="none" {...stroke} strokeWidth={5} />;
    if (expression === "surprised") return <g key={side}><circle cx={x} cy={ey} r={9} fill="#fff" {...stroke} strokeWidth={4} /><circle cx={x} cy={ey} r={4.5} fill={outline} /></g>;
    if (expression === "thinking") return <circle key={side} cx={x + 3} cy={ey - 4} r={5} fill={outline} />;
    if (expression === "angry") return <g key={side}><circle cx={x} cy={ey + 2} r={5} fill={outline} /><path d={`M${x - 10} ${ey - 8 - side * 4} L${x + 10} ${ey - 8 + side * 4}`} {...stroke} strokeWidth={5} /></g>;
    if (config.eyes === "sleepy") return <path key={side} d={`M${x - 8} ${ey} Q${x} ${ey + 6} ${x + 8} ${ey}`} fill="none" {...stroke} strokeWidth={5} />;
    if (config.eyes === "wink" && side === 1) return <path key={side} d={`M${x - 7} ${ey + 2} Q${x} ${ey - 6} ${x + 7} ${ey + 2}`} fill="none" {...stroke} strokeWidth={5} />;
    return (
      <g key={side}>
        <circle cx={x} cy={ey} r={config.eyes === "sparkle" ? 7 : 5.5} fill={outline} />
        {config.eyes === "sparkle" && <circle cx={x + 2.5} cy={ey - 2.5} r={2.2} fill="#fff" />}
      </g>
    );
  };

  const noseY = cy + ry * 0.06;
  const mouth =
    expression === "happy" ? <path d={`M${92} ${noseY + 8} Q100 ${noseY + 18} 108 ${noseY + 8}`} fill="#b3394a" {...stroke} strokeWidth={3.5} />
    : expression === "sad" ? <path d={`M92 ${noseY + 16} Q100 ${noseY + 8} 108 ${noseY + 16}`} fill="none" {...stroke} strokeWidth={3.5} />
    : expression === "surprised" ? <ellipse cx={100} cy={noseY + 14} rx={4} ry={5} fill="#b3394a" />
    : expression === "angry" ? <path d={`M93 ${noseY + 14} L107 ${noseY + 14}`} {...stroke} strokeWidth={3.5} />
    : null;

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={label ?? "Your companion"} className={`creature-svg${animated ? " animated" : ""}`}>
      <defs><clipPath id={clip}><ellipse cx={100} cy={cy} rx={rx} ry={ry} /></clipPath></defs>
      {expression === "angry" && <path d="M100 18 C130 48 170 70 168 120 C166 165 130 190 100 190 C70 190 34 165 32 120 C30 70 70 48 100 18Z" fill="#ee6a1f" opacity={0.9} />}
      <g className="creature-bob">
        {/* tail, behind everything */}
        {config.tail === "small" && <circle cx={100 + rx - 2} cy={bottom - 14} r={11} fill={body} {...stroke} />}
        {config.tail === "long" && <path d={`M${100 + rx - 6} ${bottom - 14} Q${100 + rx + 34} ${bottom - 10} ${100 + rx + 26} ${bottom - 52}`} fill="none" stroke={outline} strokeWidth={22} strokeLinecap="round" />}
        {config.tail === "long" && <path d={`M${100 + rx - 6} ${bottom - 14} Q${100 + rx + 34} ${bottom - 10} ${100 + rx + 26} ${bottom - 52}`} fill="none" stroke={body} strokeWidth={9} strokeLinecap="round" />}
        {config.tail === "curl" && <path d={`M${100 + rx - 6} ${bottom - 12} C${100 + rx + 30} ${bottom + 4} ${100 + rx + 34} ${bottom - 34} ${100 + rx + 14} ${bottom - 30}`} fill="none" {...stroke} />}
        {/* ears */}
        {config.ears === "round" && [-1, 1].map((s) => <circle key={s} cx={100 + s * rx * 0.62} cy={top + 8} r={15} fill={body} {...stroke} />)}
        {config.ears === "pointy" && [-1, 1].map((s) => <path key={s} d={`M${100 + s * rx * 0.28} ${top + 10} L${100 + s * rx * 0.66} ${top - 20} L${100 + s * rx * 0.86} ${top + 22}Z`} fill={body} {...stroke} />)}
        {config.ears === "long" && [-1, 1].map((s) => <ellipse key={s} cx={100 + s * rx * 0.4} cy={top - 14} rx={12} ry={32} fill={body} {...stroke} transform={`rotate(${s * 10} ${100 + s * rx * 0.4} ${top - 14})`} />)}
        {config.ears === "horns" && [-1, 1].map((s) => <path key={s} d={`M${100 + s * rx * 0.3} ${top + 8} L${100 + s * rx * 0.46} ${top - 24} L${100 + s * rx * 0.62} ${top + 14}Z`} fill={accent} {...stroke} />)}
        {/* wings */}
        {config.wings === "small" && [-1, 1].map((s) => <ellipse key={s} cx={100 + s * (rx + 6)} cy={cy + 4} rx={13} ry={20} fill={body} {...stroke} transform={`rotate(${s * 26} ${100 + s * (rx + 6)} ${cy + 4})`} />)}
        {config.wings === "big" && [-1, 1].map((s) => <path key={s} d={`M${100 + s * (rx - 6)} ${cy - 14} Q${100 + s * (rx + 52)} ${cy - 60} ${100 + s * (rx + 44)} ${cy + 10} Q${100 + s * (rx + 22)} ${cy + 2} ${100 + s * (rx - 6)} ${cy + 22}Z`} fill={body} {...stroke} />)}
        {/* body */}
        <ellipse cx={100} cy={cy} rx={rx} ry={ry} fill={body} {...stroke} />
        <g clipPath={`url(#${clip})`}>
          {config.marking === "spots" && [[78, cy + 20, 8], [124, cy + 10, 6], [108, cy + 34, 5], [84, cy - 22, 5]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={accent} opacity={0.55} />)}
          {config.marking === "stripes" && [0, 1, 2].map((i) => <path key={i} d={`M${100 - rx} ${cy - 12 + i * 22} Q100 ${cy - 22 + i * 22} ${100 + rx} ${cy - 12 + i * 22}`} fill="none" stroke={accent} strokeWidth={8} opacity={0.45} />)}
          {config.marking === "belly" && <ellipse cx={100} cy={cy + ry * 0.45} rx={rx * 0.55} ry={ry * 0.5} fill="#fff" opacity={0.7} />}
          {config.marking === "mask" && <ellipse cx={100} cy={ey} rx={rx * 0.8} ry={ry * 0.32} fill={accent} opacity={0.4} />}
        </g>
        <ellipse cx={100} cy={cy} rx={rx} ry={ry} fill="none" {...stroke} />
        {/* face */}
        {[-1, 1].map((s) => <ellipse key={s} cx={100 + s * rx * 0.62} cy={cy + ry * 0.2} rx={11} ry={8} fill={cheeks} opacity={0.85} />)}
        <g className="creature-eyes">{[-1, 1].map((s) => eye(s as -1 | 1))}</g>
        {nose === "beak" && <ellipse cx={100} cy={noseY} rx={expression === "surprised" ? 6 : 5} ry={expression === "happy" ? 6.5 : 7} fill="#f28c28" {...stroke} strokeWidth={3.5} />}
        {nose === "button" && <ellipse cx={100} cy={noseY} rx={5} ry={3.8} fill={outline} />}
        {nose === "snout" && <><ellipse cx={100} cy={noseY + 4} rx={17} ry={12} fill="#f3e3cf" opacity={0.9} /><ellipse cx={100} cy={noseY} rx={5.5} ry={4} fill={outline} /></>}
        {nose !== "beak" && mouth}
        {nose === "beak" && (expression === "angry" || expression === "sad") && <path d={`M${expression === "angry" ? 92 : 93} ${noseY + 15} L108 ${noseY + 15}`} fill="none" stroke="none" />}
        {expression === "sad" && [-1, 1].map((s) => <path key={s} d={`M${100 + s * ex} ${ey + 8} q${s * -3} 16 0 30 q8 4 8 -4 q-6 -14 -8 -26Z`} fill="#7ec3f2" opacity={0.9} />)}
        {expression === "angry" && <path d="M138 62 l6 -4 M138 62 l4 8 M146 66 l7 -2" stroke="#d6322f" strokeWidth={4} strokeLinecap="round" />}
        {expression === "thinking" && <g fill={outline} opacity={0.7}><circle cx={146} cy={top + 4} r={3} /><circle cx={156} cy={top - 8} r={4} /><circle cx={168} cy={top - 22} r={5} /></g>}
        {closed && expression === "sleepy" && <text x={146} y={top + 6} fontSize={22} fontWeight={700} fill={outline} className="creature-zzz">z</text>}
        {/* accessories */}
        {config.glasses === "round" && <g fill="none" stroke={outline} strokeWidth={4}>{[-1, 1].map((s) => <circle key={s} cx={100 + s * ex} cy={ey} r={13} />)}<path d={`M${100 - ex + 13} ${ey} L${100 + ex - 13} ${ey}`} /></g>}
        {config.glasses === "sunglasses" && <g fill="#2f2a33" stroke={outline} strokeWidth={4}>{[-1, 1].map((s) => <rect key={s} x={100 + s * ex - 14} y={ey - 9} width={28} height={18} rx={7} />)}<path d={`M${100 - ex + 14} ${ey - 2} L${100 + ex - 14} ${ey - 2}`} fill="none" /></g>}
        {config.neck === "bow" && <g fill={accent} {...stroke} strokeWidth={4}><path d={`M100 ${bottom - 8} L80 ${bottom - 20} L80 ${bottom + 4}Z`} /><path d={`M100 ${bottom - 8} L120 ${bottom - 20} L120 ${bottom + 4}Z`} /><circle cx={100} cy={bottom - 8} r={6} /></g>}
        {config.neck === "scarf" && <g fill={accent} {...stroke} strokeWidth={4}><path d={`M${100 - rx * 0.7} ${bottom - 18} Q100 ${bottom + 2} ${100 + rx * 0.7} ${bottom - 18} L${100 + rx * 0.62} ${bottom - 4} Q100 ${bottom + 14} ${100 - rx * 0.62} ${bottom - 4}Z`} /><path d={`M${100 + 14} ${bottom} L${100 + 26} ${bottom + 24} L${100 + 8} ${bottom + 20}Z`} /></g>}
        {config.neck === "bell" && <g {...stroke} strokeWidth={4}><path d={`M${100 - rx * 0.6} ${bottom - 14} Q100 ${bottom + 4} ${100 + rx * 0.6} ${bottom - 14}`} fill="none" stroke={accent} /><circle cx={100} cy={bottom + 2} r={7} fill="#e6b422" /></g>}
        {config.hat === "beanie" && <g fill={accent} {...stroke} strokeWidth={5}><path d={`M${100 - rx * 0.7} ${top + 14} Q100 ${top - 40} ${100 + rx * 0.7} ${top + 14}Z`} /><circle cx={100} cy={top - 18} r={8} fill="#fff" /></g>}
        {config.hat === "party" && <g {...stroke} strokeWidth={5}><path d={`M${100 - 22} ${top + 10} L100 ${top - 46} L${100 + 22} ${top + 10}Z`} fill={accent} /><circle cx={100} cy={top - 48} r={6} fill="#fff" /></g>}
        {config.hat === "wizard" && <g {...stroke} strokeWidth={5}><path d={`M${100 - 40} ${top + 12} L100 ${top - 56} L${100 + 40} ${top + 12}Z`} fill={accent} /><path d={`M${100 - 52} ${top + 12} L${100 + 52} ${top + 12}`} /><circle cx={104} cy={top - 18} r={5} fill="#e6b422" stroke="none" /></g>}
        {config.hat === "crown" && <path d={`M${100 - 28} ${top + 8} L${100 - 28} ${top - 18} L${100 - 14} ${top - 4} L100 ${top - 24} L${100 + 14} ${top - 4} L${100 + 28} ${top - 18} L${100 + 28} ${top + 8}Z`} fill="#e6b422" {...stroke} strokeWidth={5} />}
      </g>
    </svg>
  );
}
