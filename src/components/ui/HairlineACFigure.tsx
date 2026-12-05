"use client";

import { useEffect, useRef } from "react";
import { HL } from "@/lib/hairline-kernel";

/**
 * Interactive isometric louver array built on the @lucasmarkes/hairline engine.
 * Hover or move across the louvers to articulate discharge angle and highlight airflow flow path.
 */
export default function HairlineACFigure() {
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const readRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const svg = svgRef.current;
    const read = readRef.current;
    if (!stage || !svg || !read) return;

    HL.inject(document);

    const bag = HL.disposer();
    const N = 6;
    const W = 94;
    const H = 42;
    const G = 15;
    const TK = 1.6;
    const REST = -16;
    const BACK = -26;
    const FWD = 18;
    const LIFT = 12;
    const X0 = -6;
    const X1 = W + 6;
    const Y0 = -10;
    const Y1 = (N - 1) * G + 10;
    const WH = 18;
    const WR = 6;
    const WT = 2.6;

    const LR = (pts: Array<[number, number]>) =>
      pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse();

    const C = HL.Cam(45, 0.5, 1.55);
    HL.fit(
      C,
      [
        [X0, Y0, 0],
        [X1, Y1, -6],
        [X1, Y0, 0],
        [X0, Y1, 0],
        [X0, Y0, H],
        [X1, Y0, H + LIFT],
      ],
      200,
      166
    );
    const P = HL.proj(C);
    const front = HL.facing(C);

    const outer = HL.rrect(X0, Y0, X1, Y1, WR, 6);
    const inner = HL.rrect(X0 + WT, Y0 + WT, X1 - WT, Y1 - WT, WR - WT, 6);

    const iF = LR(HL.ringAt(P, HL.run(inner, front), WH));
    const oT = LR(HL.ringAt(P, HL.run(outer, front), WH));
    const oB = LR(HL.ringAt(P, HL.run(outer, front), 0));

    const farPaths: Array<[string, string]> = [
      [HL.poly(HL.hull(HL.ringAt(P, outer, 0).concat(HL.ringAt(P, outer, WH)))), "sil"],
      [HL.poly(HL.ringAt(P, inner, WH)), "nf"],
      [HL.open(HL.ringAt(P, HL.run(inner, (q) => !front(q)), 2.5)), "nf lo"],
    ];

    const nearPaths: Array<[string, string]> = [
      [HL.poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), "fo"],
      [HL.open(oT), "nf lo"],
      [HL.open(iF), "nf"],
      [HL.open([oT[0], ...oB, oT[oT.length - 1]]), "nf sil"],
    ];

    const shape = HL.fillet(
      [
        [0, 0],
        [W, 0],
        [W, H],
        [0, H],
      ],
      [1.5, 1.5, 3, 3]
    );

    const pose = (i: number, th: number, lift: number) => {
      const yb = i * G;
      const s = Math.sin(HL.rad(th));
      const c = Math.cos(HL.rad(th));
      const w = (u: number, v: number) => P(u, yb + v * s, v * c + lift);
      const wb = (u: number, v: number) =>
        P(u, yb + v * s - TK * c, v * c + TK * s + lift);

      const vents = [H - 12, H - 20, H - 28]
        .map((v) => HL.seg(w(8, v), w(W - 8, v)))
        .join("");

      const dotPt = w(W - 10, H - 6);
      return {
        back: HL.poly(shape.map((p) => wb(p[0], p[1]))),
        face: HL.poly(shape.map((p) => w(p[0], p[1]))),
        vents,
        dotPt,
      };
    };

    const g = HL.mk("g", {}, svg);
    HL.reflect(svg, g, P, front, outer, 0, 12);
    for (const [d, cls] of farPaths) {
      HL.mk("path", { d, class: cls }, g);
    }

    const vanes: Array<{
      back: SVGElement;
      face: SVGElement;
      vents: SVGElement;
      dot: SVGElement;
      a: ReturnType<typeof HL.tween>;
      z: ReturnType<typeof HL.tween>;
    }> = [];

    for (let i = 0; i < N; i++) {
      const grp = HL.mk("g", {}, g);
      const back = HL.mk("path", { class: "lo" }, grp);
      const face = HL.mk("path", { class: i === N - 1 ? "sil hi" : "sil" }, grp);
      const vents = HL.mk("path", { class: "nf lo" }, grp);
      const dot = HL.mk(
        "circle",
        { r: 1.5, class: i === N - 1 ? "dot" : "dot off" },
        grp
      );
      vanes.push({
        back,
        face,
        vents,
        dot,
        a: HL.tween(REST - (N - 1 - i) * 1.4),
        z: HL.tween(0),
      });
    }

    for (const [d, cls] of nearPaths) {
      HL.mk("path", { d, class: cls }, g);
    }

    const topCenter = (i: number) =>
      P(W / 2, i * G + H * Math.sin(HL.rad(REST)), H * Math.cos(HL.rad(REST)));
    const c0 = topCenter(0);
    const c1 = topCenter(1);
    const dVec = [c1[0] - c0[0], c1[1] - c0[1]];
    const px0 = P(0, 0, 0);
    const px1 = P(1, 0, 0);
    const ex = [px1[0] - px0[0], px1[1] - px0[1]];
    const halfWidth = W / 2 + 8;
    const det = dVec[0] * ex[1] - dVec[1] * ex[0];

    const hit = ([x, y]: [number, number]) => {
      const qx = x - c0[0];
      const qy = y - c0[1];
      const s = (qx * ex[1] - qy * ex[0]) / det;
      const r = (dVec[0] * qy - dVec[1] * qx) / det;
      if (Math.abs(r) > halfWidth || s < -0.5 || s > N + 0.8) return -1;
      return HL.clamp(Math.round(s), 0, N - 1);
    };

    const draw = (i: number, th: number, lift: number) => {
      const v = vanes[i];
      const q = pose(i, th, lift);
      v.back.setAttribute("d", q.back);
      v.face.setAttribute("d", q.face);
      v.vents.setAttribute("d", q.vents);
      HL.place(v.dot, q.dotPt);
    };

    const board = HL.register(stage, (_dt, now) => {
      let moving = false;
      vanes.forEach((v, i) => {
        draw(i, HL.tval(v.a, now), HL.tval(v.z, now));
        if (!HL.tdone(v.a, now) || !HL.tdone(v.z, now)) moving = true;
      });
      return moving;
    });
    bag.add(board.unregister);

    let active = -1;
    const setActive = (a: number) => {
      if (a === active) return;
      const now = performance.now();
      const from = a >= 0 ? a : active;
      active = a;

      vanes.forEach((v, i) => {
        const delay = Math.abs(i - from) * 42;
        const targetAngle =
          a < 0
            ? REST - (N - 1 - i) * 1.4
            : i < a
            ? BACK
            : i > a
            ? FWD
            : 2;
        HL.tset(v.a, targetAngle, now, delay);
        HL.tset(v.z, a === i ? LIFT : 0, now, delay);
        const isHighlighted = a < 0 ? i === N - 1 : i === a;
        v.face.classList.toggle("hi", isHighlighted);
        v.dot.classList.toggle("off", !isHighlighted);
      });

      read.textContent =
        a < 0 ? "rest" : `vane ${String(N - a).padStart(2, "0")}`;
      board.wake();
    };

    bag.add(
      HL.pointer(stage, {
        move: (p) => setActive(hit(p)),
        leave: () => setActive(-1),
      })
    );

    const t = HL.tour(stage, [
      [155, 165],
      [205, 145],
      [250, 125],
      null,
    ]);
    bag.add(t.stop);
    bag.add(() => svg.replaceChildren());

    return () => {
      bag.dispose();
    };
  }, []);

  return (
    <div className="surface-card p-6 bg-plate">
      <div
        ref={stageRef}
        data-hairline
        className="hairline-stage relative w-full"
        aria-label="Interactive isometric cooling louver assembly diagram"
      >
        <svg ref={svgRef} viewBox="0 0 400 320" aria-hidden="true" />
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-rule pt-3 text-sm text-ink-2">
        <span>Discharge louver assembly</span>
        <span ref={readRef} className="font-mono text-xs text-muted tabular-nums">
          rest
        </span>
      </div>
    </div>
  );
}
