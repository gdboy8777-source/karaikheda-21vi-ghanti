import { renderToStaticMarkup } from "react-dom/server";
import React from "react";
import { compile } from "./timeline";
import type { Timeline } from "./timeline";
import { validate } from "./validate";
import { actorFrame, climbAt, geo } from "./perform";
import { solveArms, solveLegs } from "./rig";
import { SEAT_PROFILES, seatKindOf } from "./seats";
import { bodyBob, crankAngle, speedProfile, wheelAngle, Rickshaw, CNG } from "./vehicles";
import type { TestResult } from "./qa";

// ═══════════════════════════════════════════════════════════════════════
//  Upgrade lab tests 11–14 (blueprint §11). They measure with the SAME solvers the renderer uses (perform.ts / rig.ts / climb.ts).
// ═══════════════════════════════════════════════════════════════════════
export const TEST_TITLES2: Record<number, string> = {
  11: "আসন-স্পর্শ: বসা/ওঠায় পেলভিস–আসন সংযোগ, থাই/হাঁটু, ভাসা বা ঢোকা নেই",
  12: "মই বেয়ে ওঠা/নামা: হাত-পা রাংয়ে আটকানো, ≥৩ অবলম্বন, ভর স্থানান্তর",
  13: "যানের গতি: চাকা = দূরত্ব ÷ ব্যাসার্ধ; থামলে ঘোরা/লাফ নেই",
  14: "দৃশ্য-গভীরতা: আসন/মইয়ের সামনে-পেছনের স্তর ঠিক ক্রমে",
};
const SEAT_STORIES = ["show-sit-bench", "show-sit-cot-stool", "show-sit-floor", "show-sofa", "lab-7-sit-rise"];

export function runTest2(test: number, seed: number): TestResult {
  const notes: string[] = [];
  const failures: string[] = [];
  let critical = 0;
  let major = 0;
  const need = (ok: boolean, msg: string) => {
    if (!ok) failures.push(msg);
  };

  if (test === 11) {
    const kinds = new Set<string>();
    const rests = new Set<string>();
    let frames = 0;
    let worst = 0;
    let maxSlope = 0;
    for (const key of SEAT_STORIES) {
      const tl = compile(key, seed);
      for (const c of tl.cast) {
        let prevP: number | null = null;
        let prevDP = 0;
        let prevDX = 0;
        let prevX: number | null = null;
        for (let f = 4; f < tl.duration - 2; f++) {
          const g = geo(tl, c.id, f);
          if (!g.visible) continue;
          // continuity: no pops in pelvis height / position while sitting or rising
          if (prevP !== null && (g.sit > 0.01 || g.ph.dir !== 0) && g.moving?.kind !== "walk") {
            const dP = g.P - prevP;
            if (Math.abs(dP - prevDP) > 6.5) failures.push(`${key}/${c.id} ফ্রেম ${f}: পেলভিস ঝাঁকুনি (ত্বরণ ${Math.abs(dP - prevDP).toFixed(1)})`);
            prevDP = dP;
            const dX = g.x - (prevX ?? g.x);
            if (Math.abs(dX - prevDX) > 5) failures.push(`${key}/${c.id} ফ্রেম ${f}: x ঝাঁকুনি`);
            prevDX = dX;
          }
          prevP = g.P;
          prevX = g.x;
          if (g.ph.dir !== 0 || g.sit < 0.98) continue;
          if (g.climb) continue;
          const sp = tl.init[c.id].spot;
          const { since } = { since: 99 };
          void since;
          // seated & settled: measure the real contact
          const a = actorFrame(tl, c.id, f);
          const surfaceY = g.ry - (a.s * g.seatLocal);
          const pelvisY = a.y - a.P * a.s;
          const expect = surfaceY - 13 * a.s + g.ph.sink * a.s;
          const gap = pelvisY - expect;
          worst = Math.max(worst, Math.abs(gap));
          frames++;
          if (Math.abs(gap) > 2.6) failures.push(`${key}/${c.id} ফ্রেম ${f}: পেলভিস–আসন ফাঁক ${gap.toFixed(1)}px`);
          const legs = solveLegs({ d: a.d, px: a.px, P: a.P, sit: a.sit, sitFace: a.sitFace, face: a.face, feet: a.feet, legOv: a.legOv });
          for (const l of legs) {
            // thigh slope: it may not plunge into the seat – at most ~24° below horizontal (a high seat lowers the knee, never the thigh through the plank)
            const slope = (l.knee.y - l.hip.y) / (Math.abs(l.knee.x - l.hip.x) || 1);
            if (a.feet.L.planted && a.feet.R.planted) maxSlope = Math.max(maxSlope, slope);
            if (SEAT_PROFILES[a.seatKind].legs === "floor" && a.feet.L.planted && a.feet.R.planted && slope > 0.62) failures.push(`${key}/${c.id} ফ্রেম ${f}: উরু আসনের ভেতরে ঢুকছে (ঢাল ${slope.toFixed(2)})`);
            const gapF = Math.hypot(l.foot.x - l.want.x, l.foot.y - l.want.y);
            if (gapF > 3.5) failures.push(`${key}/${c.id} ফ্রেম ${f}: পা নাগাল ছাড়া ${gapF.toFixed(1)}px`);
            if (SEAT_PROFILES[a.seatKind].legs === "cross") {
              const ankleDy = a.y + l.foot.y * a.s - surfaceY;
              if (Math.abs(ankleDy) > 14 * a.s) failures.push(`${key}/${c.id} ফ্রেম ${f}: গোড়ালি আসনের উপর নেই (${ankleDy.toFixed(0)}px)`);
            }
          }
          kinds.add(seatKindOf(sp));
          kinds.add(a.seatKind);
          rests.add(tl.by[c.id] ? geo(tl, c.id, f).style.rest : "");
        }
      }
      const r = validate(tl);
      critical += r.critical;
      major += r.major;
      for (const v of r.violations.filter((x) => x.sev === "critical")) failures.push(`[${v.check}] ${key}: ${v.msg}`);
    }
    need(kinds.size >= 4, `আসনের ধরন মাত্র ${kinds.size}টি যাচাই হয়েছে`);
    notes.push(`সর্বোচ্চ থাই-ঢাল (পোঁতা পা): ${maxSlope.toFixed(2)}`, `আসন: ${[...kinds].join(", ")}`, `ভঙ্গি: ${[...rests].join(", ")}`, `${frames}টি স্থির-বসা ফ্রেমে সর্বোচ্চ পেলভিস–আসন ফাঁক ${worst.toFixed(2)}px`);
  }

  if (test === 12) {
    const tl = compile("show-ladder", seed);
    const id = tl.cast.find((c) => tl.by[c.id].climbs.length)!.id;
    let held = 0;
    let worstHand = 0;
    let worstFoot = 0;
    let prev: ReturnType<typeof climbAt> = null;
    let prevElev = 0;
    for (let f = 0; f < tl.duration; f++) {
      const cs = climbAt(tl, id, f);
      if (cs && cs.w > 0.98) {
        const a = actorFrame(tl, id, f);
        const arms = solveArms({ d: a.d, P: a.P, bodyTurn: a.bodyTurn, lean: a.lean, arms: a.arms });
        const legs = solveLegs({ d: a.d, px: a.px, P: a.P, sit: a.sit, sitFace: a.sitFace, face: a.face, feet: a.feet, legOv: a.legOv });
        const t = f - cs.rec.f0;
        const mid = t > cs.rec.plan.mount + 2 && t < cs.rec.plan.T - cs.rec.plan.dismount - 1;
        for (const [h, key] of [["L", "LH"], ["R", "RH"]] as const) {
          const lb = cs.pose.limbs[key];
          if (lb.rung === null || lb.engaged < 0.99) continue;
          const wp = { x: a.x + arms[h].end.x * a.s, y: a.y + arms[h].end.y * a.s };
          const err = Math.hypot(wp.x - lb.at.x, wp.y - lb.at.y);
          worstHand = Math.max(worstHand, err);
          held++;
          if (err > 6) failures.push(`ফ্রেম ${f}: ${key} হাত রাং থেকে ${err.toFixed(1)}px দূরে`);
          if (!arms[h].reachable) failures.push(`ফ্রেম ${f}: ${key} হাত নাগালের বাইরে`);
        }
        for (const l of legs) {
          const lb = cs.pose.limbs[l.S > 0 ? "RF" : "LF"];
          if (lb.rung === null) continue;
          const wp = { x: a.x + l.foot.x * a.s, y: a.y + l.foot.y * a.s };
          const err = Math.hypot(wp.x - (lb.at.x + (l.S > 0 ? 0 : 0)), wp.y - lb.at.y);
          worstFoot = Math.max(worstFoot, err);
          if (err > 7) failures.push(`ফ্রেম ${f}: ${l.S > 0 ? "ডান" : "বাঁ"} পা রাংয়ের উপর নেই (${err.toFixed(1)}px)`);
          if (!l.reachable) failures.push(`ফ্রেম ${f}: পা নাগালের বাইরে`);
        }
        if (mid && cs.pose.supports < 3) failures.push(`ফ্রেম ${f}: অবলম্বন ${cs.pose.supports} (<৩)`);
        // no drift of a held limb
        if (prev && prev.rec === cs.rec) {
          for (const k of ["LH", "RH", "LF", "RF"] as const) {
            const A = prev.pose.limbs[k];
            const B = cs.pose.limbs[k];
            if (A.rung !== null && B.rung !== null && A.rung === B.rung && Math.hypot(A.at.x - B.at.x, A.at.y - B.at.y) > 0.01) failures.push(`ফ্রেম ${f}: ${k} রাংয়ে থেকেও সরছে`);
          }
          // body only rises while a foot gives support
          const moving = ["LF", "RF"].some((k) => cs.pose.limbs[k as "LF" | "RF"].moving !== null || prev!.pose.limbs[k as "LF" | "RF"].moving !== null);
          const dElev = cs.pose.elev - prevElev;
          if (!moving && Math.abs(dElev) > 0.05) failures.push(`ফ্রেম ${f}: পা না নড়ে শরীর ${dElev.toFixed(2)}px সরেছে`);
          if (cs.rec.plan.up && dElev < -0.6) failures.push(`ফ্রেম ${f}: ওঠার সময় শরীর নেমেছে`);
          if (!cs.rec.plan.up && dElev > 0.6) failures.push(`ফ্রেম ${f}: নামার সময় শরীর উঠেছে`);
        }
        prev = cs;
        prevElev = cs.pose.elev;
      } else prev = null;
    }
    const recs = tl.by[id].climbs;
    const up = recs.find((r) => r.plan.up);
    const down = recs.find((r) => !r.plan.up);
    need(!!up && !!down, "ওঠা ও নামা দুটোই থাকতে হবে");
    if (up && down) {
      need(up.plan.moves[0].limb !== down.plan.moves[0].limb, "নামা কি শুধু ওঠার উল্টো? (সূচনা-অঙ্গ একই)");
      need(down.plan.T > up.plan.T * 0.8, "নামা সাবধানী (ধীর) নয়");
    }
    need(held > 100, `হোল্ড-ফ্রেম মাত্র ${held}`);
    notes.push(`${held}টি হাত-ধরা ফ্রেম: সর্বোচ্চ হাত-ফাঁক ${worstHand.toFixed(2)}px, পা-ফাঁক ${worstFoot.toFixed(2)}px`, `ওঠা ${up?.plan.T}ফ্রেম · নামা ${down?.plan.T}ফ্রেম`);
    const r = validate(tl);
    critical += r.critical;
    major += r.major;
  }

  if (test === 13) {
    const prof = speedProfile([[0, 3.4], [60, 3.4], [100, 0], [160, 0], [200, 3.2], [240, 3.2]]);
    let prevO = prof.s(0);
    let prevA = wheelAngle(prevO, 46);
    let prevC = crankAngle(prevO);
    let stopped = 0;
    let ratio: number | null = null;
    for (let f = 1; f <= 240; f++) {
      const o = prof.s(f);
      const v = prof.v(f);
      const a = wheelAngle(o, 46);
      const dO = o - prevO;
      const dA = a - prevA;
      need(Math.abs(((dA * Math.PI) / 180) * 46 - dO) < 1e-6, `ফ্রেম ${f}: চাকার কোণ দূরত্বের সমানুপাতিক নয়`);
      need(dO >= -1e-9, "দূরত্ব কমেছে");
      if (v === 0 && prof.v(f - 1) === 0) {
        stopped++;
        need(Math.abs(dA) < 1e-9, `ফ্রেম ${f}: থেমে থাকা চাকা ঘুরছে`);
        need(Math.abs(crankAngle(o) - prevC) < 1e-9, `ফ্রেম ${f}: থেমে থাকলেও প্যাডেল ঘুরছে`);
        need(bodyBob(o, v) === 0, `ফ্রেম ${f}: থেমে থাকা যান লাফাচ্ছে`);
      }
      if (dO > 0.5) {
        const r = (crankAngle(o) - prevC) / dO;
        if (ratio === null) ratio = r;
        else need(Math.abs(r - ratio) < 1e-9, "প্যাডেল–গতির অনুপাত স্থির নয়");
      }
      prevO = o;
      prevA = a;
      prevC = crankAngle(o);
    }
    need(stopped > 40, "থামার অংশ নেই");
    // rendered markup: a stationary rickshaw is IDENTICAL on any frame (no f-driven wobble)
    const mk = (f: number) => renderToStaticMarkup(React.createElement("svg", null, React.createElement(Rickshaw, { x: 0, y: 0, f, odo: 123, speed: 0 })));
    need(mk(10) === mk(777), "স্থির রিকশা ফ্রেমভেদে আলাদা আঁকা হচ্ছে");
    const cng = (f: number) => renderToStaticMarkup(React.createElement("svg", null, React.createElement(CNG, { x: 0, y: 0, f, odo: 55, speed: 0 })));
    const ty = (m: string) => Number(/translate\(0,([-\d.e]+)\)/.exec(m)?.[1] ?? "0");
    let amp = 0;
    for (let f = 0; f < 40; f++) amp = Math.max(amp, Math.abs(ty(cng(f))));
    need(amp <= 0.4, `স্থির সিএনজির কাঁপুনি ${amp.toFixed(2)}px (>0.4)`);
    notes.push(`${stopped}টি থামা-ফ্রেমে চাকা/প্যাডেল/বাউন্স = 0`, `ইঞ্জিন-আইডল কাঁপুনি ≤ ${amp.toFixed(2)}px`);
  }

  if (test === 14) {
    for (const [key, id, front, back] of [["show-sit-floor", "charpai", "x-charpai-f", "x-charpai-b"]] as const) {
      const tl = compile(key, seed);
      const sp = tl.scene.spots.find((s) => s.id === id)!;
      const L = tl.scene.layers({ f: 0, doorOpen: 0, blackout: 0, candle: 0, flash: 0 });
      const lf = L.find((l) => l.key === front);
      const lb = L.find((l) => l.key === back);
      need(!!lf && !!lb, "আসনের সামনে/পেছনের স্তর নেই");
      if (lf && lb) need(lb.y < sp.y && sp.y < lf.y, "বসা মানুষ সামনের ও পেছনের স্তরের মাঝে নেই");
    }
    const tl = compile("show-ladder", seed);
    const lad = tl.scene.climbables![0];
    const L = tl.scene.layers({ f: 0, doorOpen: 0, blackout: 0, candle: 0, flash: 0 });
    const ll = L.find((l) => l.key === "x-ladder")!;
    for (const c of tl.cast) {
      for (let f = 0; f < tl.duration; f += 5) {
        const a = actorFrame(tl, c.id, f);
        if (a.climb && a.climbW > 0.5) need(a.y + a.elev > ll.y, `ফ্রেম ${f}: মইয়ের পেছনে আঁকা হচ্ছে (ক্রম ভুল)`);
      }
    }
    need(lad.rungs >= 8, "মইয়ের রাং কম");
    notes.push("চারপাই: পেছনের স্তর < বসা মানুষ < সামনের রেল; মই: আরোহী মইয়ের সামনে");
    const r = validate(tl);
    critical += r.critical;
    major += r.major;
  }
  // group identical failures that only differ by frame number
  const grp = new Map<string, { first: string; n: number }>();
  for (const m of failures) {
    const k = m.replace(/ফ্রেম \d+/, "ফ্রেম N").replace(/[\d.]+px/g, "Npx").replace(/\(ঢাল [\d.]+\)/, "");
    const g = grp.get(k);
    if (g) g.n++;
    else grp.set(k, { first: m, n: 1 });
  }
  const uniq = [...grp.values()].map((g) => (g.n > 1 ? `${g.first}  (×${g.n} ফ্রেম)` : g.first));
  return { test, title: TEST_TITLES2[test], seed, pass: uniq.length === 0 && critical === 0, critical, major, notes, failures: [...uniq.slice(0, 14), ...(critical ? [`${critical}টি critical ভ্যালিডেশন`] : [])] };
}

export function runAll2(seeds: number[], tests = [11, 12, 13, 14]) {
  const out: TestResult[] = [];
  for (const seed of seeds) for (const t of tests) out.push(runTest2(t, seed));
  return out;
}
export type { Timeline };
