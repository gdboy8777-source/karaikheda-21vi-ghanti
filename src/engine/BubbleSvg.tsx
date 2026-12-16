import React from "react";
import { Easing, interpolate, spring } from "remotion";
import type { Timeline } from "./timeline";
import { bubbleWindow } from "./perform";
import { FONT } from "./fonts";
import { BUBBLE_FONT_PX, NAME_PX, PlacedBubble, textInset } from "./bubbles";
import { FPS } from "./consts";

export const BubbleSvg: React.FC<{ b: PlacedBubble; tl: Timeline; f: number }> = ({ b, tl, f }) => {
  const line = tl.lines[b.lineId];
  const { appear, vanish } = bubbleWindow(tl, line);
  const color = tl.cast.find((c) => c.id === b.who)!.spec.color;
  const pop = spring({ frame: f - appear, fps: FPS, config: { damping: 11, stiffness: 190, mass: 0.6 } });
  const out = interpolate(f, [line.end + 2, Math.max(vanish, line.end + 5)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.quad) });
  const scale = (0.45 + pop * 0.55) * (0.92 + out * 0.08);
  const words = b.lines.join(" ").split(" ");
  const prog = interpolate(f, [line.start, line.start + (line.end - line.start) * 0.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shown = Math.ceil(prog * words.length);
  let wi = 0;
  const { tail } = b;
  const tailPath =
    tail.side === "top"
      ? `M ${tail.bx - 26},${b.y + 2} L ${tail.tx},${tail.ty} L ${tail.bx + 26},${b.y + 2} Z`
      : tail.side === "bottom"
      ? `M ${tail.bx - 26},${b.y + b.h - 2} L ${tail.tx},${tail.ty} L ${tail.bx + 26},${b.y + b.h - 2} Z`
      : tail.side === "right"
        ? `M ${b.x + b.w - 2},${tail.by - 22} L ${tail.tx},${tail.ty} L ${b.x + b.w - 2},${tail.by + 22} Z`
        : `M ${b.x + 2},${tail.by - 22} L ${tail.tx},${tail.ty} L ${b.x + 2},${tail.by + 22} Z`;
  return (
    <g opacity={out} transform={`translate(${tail.tx} ${tail.ty}) scale(${scale}) translate(${-tail.tx} ${-tail.ty})`}>
      <rect x={b.x + 6} y={b.y + 7} width={b.w} height={b.h} rx={30} fill="rgba(43,29,51,0.9)" />
      <path d={tailPath} fill="#fffaf0" stroke="#2b1d33" strokeWidth={5} strokeLinejoin="round" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={30} fill="#fffaf0" stroke="#2b1d33" strokeWidth={5} />
      {tail.side === "bottom" && <rect x={tail.bx - 22} y={b.y + b.h - 6} width={44} height={9} fill="#fffaf0" />}
      <text x={b.x + textInset.x} y={b.y + textInset.y - 8} fontFamily={FONT} fontWeight={700} fontSize={NAME_PX} fill={color}>
        {tl.names[b.who]}
      </text>
      {b.lines.map((ln, li) => {
        const ws = ln.split(" ");
        return (
          <text key={li} x={b.x + textInset.x} y={b.y + textInset.y + (li + 1) * textInset.lineH - 14} fontFamily={FONT} fontWeight={600} fontSize={BUBBLE_FONT_PX} fill="#2b1d33" xmlSpace="preserve">
            {ws.map((w, k) => {
              const vis = wi++ < shown;
              return (
                <tspan key={k} opacity={vis ? 1 : 0}>
                  {w}
                  {k < ws.length - 1 ? " " : ""}
                </tspan>
              );
            })}
          </text>
        );
      })}
    </g>
  );
};

