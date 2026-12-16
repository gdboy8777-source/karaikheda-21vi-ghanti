import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { compile } from "./timeline";
import { validate } from "./validate";
import { INDIA_STORIES } from "./stories";
import { INDIA_ARCHS } from "./indiaCast";
import { INDIA_PROFILES } from "./india/stories";
import { makeCharacter } from "./cast";
import { actorFrame } from "./perform";
import { solveArms, headXY } from "./rig";
import { FACE_SCALE } from "./indiaArt";
import { SCENES, INDIA_SCENE_LIST } from "./scenes";
import { KIT_CATALOG } from "./india/kit";
import { ANIMAL_CATALOG, Cow, Camel, Dog, Donkey } from "./india/animals";
import { AutoRickshaw, Bicycle, Bus, ERickshaw, Handcart, Motorcycle, Scooter, Taxi, Tractor, Truck, VEHICLE_CATALOG } from "./india/vehicles";
import { BgCrowd, CROWD_N } from "./india/common";
import { autoPlan, camFor, shotAt } from "./india/cinema";
import type { TestResult } from "./qa";

export const INDIA_TEST_TITLES: Record<number, string> = {
  15: "भारतीय किरदार-लाइब्रेरी: 60+ आर्कटाइप, रिग-संगत, अलग डिज़ाइन",
  16: "सभी हिंदी कहानियाँ: validator में critical = 0 (5 सीड)",
  17: "नई क्रियाएँ: झाड़ू/कलछी/गूँथना/तह/झटकना + चेहरा पोंछना — हाथ का संपर्क व सहज गति",
  18: "वाहन-यांत्रिकी: पहिये का कोण = तय दूरी ÷ त्रिज्या, रुकने पर 0",
  19: "जानवरों की चाल: चलने की अवस्था दूरी से चलती है (पैर पिछलते नहीं)",
  20: "कैमरा/सिनेमैटिक्स: चिकनी, प्रेरित चालें; दो-व्यक्ति कॉल में दोनों फ़्रेम में",
  21: "दुनिया/एसेट QA: कोई NaN/undefined नहीं, देवनागरी साइनेज, अलग-अलग लाइब्रेरी एंट्री",
  22: "भीड़ घनत्व (कम<मध्यम<अधिक) और स्थान-प्रोफ़ाइल पूर्णता",
};
const mk = (test: number, seed: number): TestResult => ({ test, title: INDIA_TEST_TITLES[test], seed, pass: true, critical: 0, major: 0, notes: [], failures: [] });
const fail = (r: TestResult, m: string) => {
  r.pass = false;
  r.failures.push(m);
};

const DEVA = /[\u0900-\u097F]/;

export function runIndia(seeds: number[]): TestResult[] {
  const out: TestResult[] = [];
  for (const seed of seeds) {
    // ───── 15 · character library
    {
      const r = mk(15, seed);
      const ids = Object.keys(INDIA_ARCHS);
      const sigs = new Set<string>();
      const used = new Set<string>();
      for (const id of ids) {
        try {
          const sp = makeCharacter(id, seed, "t_" + id, used);
          sigs.add([sp.outfit, sp.hair, sp.beard, sp.age, sp.gender, sp.region ?? "", sp.shawl ? 1 : 0, sp.sweater ? 1 : 0, sp.bangles ? 1 : 0, sp.bindi ? 1 : 0, sp.tilak ?? "", sp.jewel ?? "", sp.glasses ? 1 : 0, sp.footwear, sp.backpack ? 1 : 0, sp.build].join("|"));
          if (sp.face && (FACE_SCALE[sp.face].x > 1.06 || FACE_SCALE[sp.face].y > 1.06 || FACE_SCALE[sp.face].x < 0.94 || FACE_SCALE[sp.face].y < 0.94)) fail(r, `${id}: चेहरे का स्केल सीमा से बाहर`);
          if (!/[\u0900-\u097F]/.test(sp.name)) fail(r, `${id}: नाम देवनागरी में नहीं (${sp.name})`);
        } catch (e) {
          fail(r, `${id}: बनाते समय त्रुटि ${(e as Error).message}`);
        }
      }
      if (ids.length < 60) fail(r, `केवल ${ids.length} आर्कटाइप (लक्ष्य ≥ 60)`);
      const outfits = new Set(ids.map((i) => makeCharacter(i, seed, "o" + i, new Set()).outfit));
      r.notes.push(`${ids.length} आर्कटाइप · ${sigs.size} अलग डिज़ाइन-हस्ताक्षर · ${outfits.size} पोशाक-परिवार`);
      if (sigs.size < 50) fail(r, `अलग डिज़ाइन-हस्ताक्षर केवल ${sigs.size} (< 50)`);
      out.push(r);
    }
    // ───── 16 · stories validate
    {
      const r = mk(16, seed);
      for (const s of INDIA_STORIES) {
        const tl = compile(s.key, seed);
        const rep = validate(tl, { step: 3 });
        r.critical += rep.critical;
        r.major += rep.major;
        const hard = tl.issues.filter((i) => i.level === "error");
        if (rep.critical) fail(r, `${s.key}: ${rep.critical} critical — ${rep.violations.filter((v) => v.sev === "critical")[0]?.msg}`);
        if (hard.length) fail(r, `${s.key}: compile error — ${hard[0].msg}`);
      }
      r.notes.push(`${INDIA_STORIES.length} कहानियाँ, major कुल ${r.major}`);
      out.push(r);
    }
    // ───── 17 · task mechanics + face wipe contact + smoothness
    {
      const r = mk(17, seed);
      const probes: { key: string; id: string; kinds: string[] }[] = [
        { key: "in-monsoon", id: "arrival", kinds: ["shake", "wipe"] },
        { key: "in-aangan", id: "padosan", kinds: ["sweep"] },
        { key: "in-aangan", id: "bahu", kinds: ["stir"] },
        { key: "in-pond", id: "woman", kinds: ["fold"] },
      ];
      for (const p of probes) {
        const tl = compile(p.key, seed);
        for (const u of tl.by[p.id].uses.filter((x) => p.kinds.includes(x.kind))) {
          let prev: { x: number; y: number }[] | null = null;
          let maxJump = 0;
          let minFace = 1e9;
          let wetStart = 0;
          let wetEnd = 0;
          for (let f = u.f0; f <= u.f1; f++) {
            const a = actorFrame(tl, p.id, f);
            const sol = solveArms({ d: a.d, P: a.P, bodyTurn: a.bodyTurn, lean: a.lean, arms: a.arms });
            const hand = (["L", "R"] as const).map((h) => ({ x: a.x + sol[h].end.x * a.s, y: a.y + sol[h].end.y * a.s }));
            if (prev) for (let i = 0; i < 2; i++) maxJump = Math.max(maxJump, Math.hypot(hand[i].x - prev[i].x, hand[i].y - prev[i].y) / a.s);
            prev = hand;
            if (u.kind === "wipe") {
              const hh = headXY(a);
              const fc = { x: a.x + hh.hx * a.s, y: a.y + hh.hy * a.s };
              const act = hand[u.hand === "R" ? 1 : 0];
              if (f > u.f0 + 16 && f < u.f1 - 16) minFace = Math.min(minFace, Math.hypot(act.x - fc.x, act.y - fc.y) / a.s);
            }
            if (f === u.f0) wetStart = a.wet;
            if (f === u.f1) wetEnd = a.wet;
          }
          const lim = u.kind === "shake" ? 52 : 34;
          if (maxJump > lim) fail(r, `${p.key}/${u.kind}: हाथ की छलांग ${maxJump.toFixed(1)}px (> ${lim})`);
          if (u.kind === "wipe") {
            if (minFace > 110) fail(r, `${p.key}: पोंछते समय हाथ चेहरे से ${minFace.toFixed(0)}px दूर`);
            if (!(wetEnd < wetStart - 0.2)) fail(r, `${p.key}: पोंछने के बाद गीलापन नहीं घटा (${wetStart.toFixed(2)}→${wetEnd.toFixed(2)})`);
            r.notes.push(`wipe: चेहरे से न्यूनतम दूरी ${minFace.toFixed(0)}px, गीलापन ${wetStart.toFixed(2)}→${wetEnd.toFixed(2)}`);
          }
          r.notes.push(`${u.kind}: अधिकतम हाथ-छलांग ${maxJump.toFixed(1)}px/फ़्रेम`);
        }
      }
      out.push(r);
    }
    // ───── 18 · vehicle mechanics
    {
      const r = mk(18, seed);
      const wheels = (el: React.ReactElement) => [...renderToStaticMarkup(el).matchAll(/translate\(([-\d.]+),([-\d.]+)\) rotate\(([-\d.e]+)\)/g)].map((m) => Number(m[3]));
      const V: [string, (o: number, f: number, sp: number) => React.ReactElement][] = [
        ["AutoRickshaw", (o, f, sp) => <AutoRickshaw x={0} y={0} f={f} odo={o} speed={sp} />],
        ["ERickshaw", (o, f, sp) => <ERickshaw x={0} y={0} f={f} odo={o} speed={sp} />],
        ["Motorcycle", (o, f, sp) => <Motorcycle x={0} y={0} f={f} odo={o} speed={sp} />],
        ["Scooter", (o, f, sp) => <Scooter x={0} y={0} f={f} odo={o} speed={sp} />],
        ["Bicycle", (o, f, sp) => <Bicycle x={0} y={0} f={f} odo={o} speed={sp} />],
        ["Bus", (o, f, sp) => <Bus x={0} y={0} f={f} odo={o} speed={sp} />],
        ["Taxi", (o, f, sp) => <Taxi x={0} y={0} f={f} odo={o} speed={sp} />],
        ["Truck", (o, f, sp) => <Truck x={0} y={0} f={f} odo={o} speed={sp} />],
        ["Tractor", (o, f, sp) => <Tractor x={0} y={0} f={f} odo={o} speed={sp} />],
        ["Handcart", (o, f, sp) => <Handcart x={0} y={0} f={f} odo={o} speed={sp} />],
      ];
      for (const [name, el] of V) {
        const a = wheels(el(100, 3, 4));
        const b = wheels(el(350, 3, 4));
        if (!a.length || a.length !== b.length) {
          fail(r, `${name}: पहिये नहीं मिले`);
          continue;
        }
        let bad = 0;
        for (let i = 0; i < a.length; i++) {
          const d1 = b[i] - a[i];
          const rad = (250 * 57.2958) / d1;
          if (!(rad > 20 && rad < 70)) bad++;
        }
        if (bad) fail(r, `${name}: ${bad} पहिये का कोण दूरी÷त्रिज्या से मेल नहीं खाता`);
        const s0 = wheels(el(100, 1, 0));
        const s1 = wheels(el(100, 50, 0));
        if (JSON.stringify(s0) !== JSON.stringify(s1)) fail(r, `${name}: रुकी हुई गाड़ी के पहिये हिल रहे हैं`);
      }
      r.notes.push(`${V.length} वाहन मॉडल जाँचे (2 दूरी-अंतर × रुकी-अवस्था)`);
      out.push(r);
    }
    // ───── 19 · animal gait periodicity
    {
      const r = mk(19, seed);
      const A: [string, number, (o: number) => React.ReactElement][] = [
        ["Cow", 92, (o) => <Cow x={0} y={0} f={10} mode="walk" odo={o} />],
        ["Buffalo", 92, (o) => <Cow x={0} y={0} f={10} kind="buffalo" mode="walk" odo={o} />],
        ["Camel", 150, (o) => <Camel x={0} y={0} f={10} mode="walk" odo={o} />],
        ["Dog", 74, (o) => <Dog x={0} y={0} f={10} mode="trot" odo={o} />],
        ["Donkey", 86, (o) => <Donkey x={0} y={0} f={10} mode="walk" odo={o} />],
      ];
      for (const [n, stride, el] of A) {
        const nz = (s: string) => s.replace(/-?\d+\.\d+(e-?\d+)?/g, (n) => (+n).toFixed(1).replace("-0.0", "0.0"));
        const m0 = nz(renderToStaticMarkup(el(40)));
        const m1 = nz(renderToStaticMarkup(el(40 + stride)));
        const m2 = nz(renderToStaticMarkup(el(40 + stride * 0.5)));
        if (m0 !== m1) fail(r, `${n}: चाल-चक्र ${stride}px पर दोहराता नहीं`);
        if (m0 === m2) fail(r, `${n}: आधे चक्र पर पैर नहीं बदले (चाल मृत)`);
      }
      const st0 = renderToStaticMarkup(<Cow x={0} y={0} f={10} mode="stand" odo={0} />);
      const st1 = renderToStaticMarkup(<Cow x={0} y={0} f={10} mode="stand" odo={500} />);
      if (st0 !== st1) fail(r, "Cow: खड़ी अवस्था में दूरी से पैर बदलते हैं");
      r.notes.push("गाय/भैंस lateral-sequence, ऊँट pace, कुत्ता/गधा diagonal trot — चक्र-आवर्तन सत्यापित");
      out.push(r);
    }
    // ───── 20 · cinematics
    {
      const r = mk(20, seed);
      for (const key of ["in-monsoon", "in-station", "in-call"]) {
        const tl = compile(key, seed);
        const plan = autoPlan(tl);
        let prev = camFor(tl, shotAt(plan, 0)!, 0);
        let worst = 0;
        let zjump = 0;
        let last = shotAt(plan, 0);
        for (let f = 1; f < tl.duration; f++) {
          const s = shotAt(plan, f);
          if (!s) continue;
          const c = camFor(tl, s, f);
          if (s === last) {
            worst = Math.max(worst, Math.abs(c.cx - prev.cx));
            zjump = Math.max(zjump, Math.abs(c.z - prev.z));
          }
          last = s;
          prev = c;
          if (c.z < 1 || c.z > 2.1) fail(r, `${key}: ज़ूम सीमा से बाहर ${c.z.toFixed(2)} @${f}`);
        }
        if (worst > 45) fail(r, `${key}: एक ही शॉट में कैमरा झटका ${worst.toFixed(0)}px/फ़्रेम`);
        if (zjump > 0.03) fail(r, `${key}: ज़ूम झटका ${zjump.toFixed(3)}`);
        const locked = plan.filter((s) => s.kind === "locked").length;
        r.notes.push(`${key}: ${plan.length} शॉट (locked ${locked}), अधिकतम pan ${worst.toFixed(1)}px/f`);
      }
      const tl = compile("in-call", seed);
      for (const f of [60, 200, 340, 520]) {
        for (const id of ["maa", "son"]) {
          const a = actorFrame(tl, id, Math.min(f, tl.duration - 2));
          if (!a.visible) fail(r, `in-call: ${id} फ़्रेम ${f} पर दिख नहीं रहा`);
          if (!a.holds.some((h) => h.kind === "phone")) fail(r, `in-call: ${id} के हाथ में फ़ोन नहीं`);
        }
      }
      out.push(r);
    }
    // ───── 21 · world / asset QA
    {
      const r = mk(21, seed);
      for (const sc of INDIA_SCENE_LIST) {
        for (const f of [0, 140, 333]) {
          const ctx = { f, doorOpen: 0, blackout: 0, candle: 0, flash: 0 };
          const Back = sc.Back;
          const m = renderToStaticMarkup(
            <svg>
              <Back ctx={ctx} />
              {sc.layers(ctx).map((l) => (
                <g key={l.key}>{l.node}</g>
              ))}
            </svg>
          );
          if (/NaN|undefined|Infinity/.test(m)) fail(r, `${sc.id}@${f}: SVG में NaN/undefined/Infinity`);
        }
        const texts = [...renderToStaticMarkup(<svg><sc.Back ctx={{ f: 0, doorOpen: 0, blackout: 0, candle: 0, flash: 0 }} /></svg>).matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map((m) => m[1]);
        const hindi = texts.filter((t) => DEVA.test(t)).length;
        if (texts.length && hindi === 0) fail(r, `${sc.id}: बोर्ड हैं पर कोई देवनागरी नहीं`);
        const keys = sc.layers({ f: 0, doorOpen: 0, blackout: 0, candle: 0, flash: 0 }).map((l) => l.key);
        if (new Set(keys).size !== keys.length) fail(r, `${sc.id}: दोहराए गए layer key`);
        if (!SCENES[sc.id]) fail(r, `${sc.id}: रजिस्टर नहीं`);
      }
      const dup = (xs: string[]) => xs.length !== new Set(xs).size;
      if (dup(KIT_CATALOG.map((e) => e.id))) fail(r, "किट कैटलॉग में दोहराए गए id");
      for (const e of KIT_CATALOG) if (dup(e.variants)) fail(r, `${e.id}: दोहराए गए variants`);
      if (dup(ANIMAL_CATALOG.map((e) => e.id))) fail(r, "जानवर कैटलॉग दोहराव");
      if (dup(VEHICLE_CATALOG.map((e) => e.id))) fail(r, "वाहन कैटलॉग दोहराव");
      r.notes.push(`${INDIA_SCENE_LIST.length} दृश्य · ${KIT_CATALOG.length} किट-डिज़ाइन · ${ANIMAL_CATALOG.length} जानवर · ${VEHICLE_CATALOG.length} वाहन-मॉडल`);
      out.push(r);
    }
    // ───── 22 · crowd + location profiles
    {
      const r = mk(22, seed);
      if (!(CROWD_N.low < CROWD_N.medium && CROWD_N.medium < CROWD_N.high)) fail(r, "भीड़-घनत्व क्रम ग़लत");
      const m = (d: "low" | "medium" | "high") => (renderToStaticMarkup(<svg><BgCrowd x1={0} x2={1900} y={900} f={50} density={d} seed={seed} /></svg>).match(/<ellipse/g) ?? []).length;
      if (!(m("low") < m("medium") && m("medium") < m("high"))) fail(r, "भीड़ के आकार घनत्व के अनुपात में नहीं");
      const a = renderToStaticMarkup(<svg><BgCrowd x1={0} x2={1900} y={900} f={50} density="high" seed={seed} /></svg>);
      const b = renderToStaticMarkup(<svg><BgCrowd x1={0} x2={1900} y={900} f={50} density="high" seed={seed + 1} /></svg>);
      if (a === b) fail(r, "अलग सीड पर भीड़ एक-जैसी");
      for (const s of INDIA_STORIES) {
        const p = INDIA_PROFILES[s.key];
        if (!p) fail(r, `${s.key}: स्थान-प्रोफ़ाइल नहीं`);
        else if (!p.hero.length) fail(r, `${s.key}: hero shots नहीं`);
        else if (!DEVA.test(p.region)) fail(r, `${s.key}: प्रोफ़ाइल हिंदी में नहीं`);
        if (![...s.beats].some((x) => x.t === "say" && DEVA.test(x.text))) fail(r, `${s.key}: हिंदी संवाद नहीं`);
      }
      r.notes.push(`भीड़ ellipse-गणना: कम ${m("low")} < मध्यम ${m("medium")} < अधिक ${m("high")}`);
      out.push(r);
    }
  }
  return out;
}
