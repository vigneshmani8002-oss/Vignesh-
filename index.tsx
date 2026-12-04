import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { AMENDMENTS, type Trigger } from "@/lib/lexforge/corpus";
import { applyAmendment, initialCorpus, run, RIGHTS_KEYWORDS, type Citation, type RunResult } from "@/lib/lexforge/engine";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LexForge — Regulatory Conflict Resolver" },
      { name: "description", content: "Map a product feature against GDPR, PIPL, CLOUD Act, SEC and DPDP; prove conflicts with verbatim citations." },
      { property: "og:title", content: "LexForge — Regulatory Conflict Resolver" },
      { property: "og:description", content: "Citation-verified conflict matrix and compliant architecture drafts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const JURIS = [["EU", "GDPR"], ["CN", "PIPL"], ["US", "CLOUD Act / SEC"], ["IN", "DPDP"]] as const;
const TRIGS: [Trigger, string][] = [["personalData", "Processes personal data"], ["crossBorderAudit", "Cross-border audit access"], ["financialRecords", "Broker-dealer communications"], ["userDeletion", "User account deletion"], ["cloudHosting", "Hosted by US cloud provider"]];

function Index() {
  const [desc, setDesc] = useState("Unified customer-chat archive for our trading app: EU and China users, hosted on US cloud, with HQ compliance auditors able to query any region.");
  const [juris, setJuris] = useState<string[]>(["EU", "CN", "US", "IN"]);
  const [trigs, setTrigs] = useState<Trigger[]>(["personalData", "crossBorderAudit", "financialRecords", "userDeletion", "cloudHosting"]);
  const [corpus, setCorpus] = useState(initialCorpus);
  const [fabricate, setFabricate] = useState(false);
  const [overrides, setOverrides] = useState<string[]>([]);
  const [overrideText, setOverrideText] = useState("");
  const [result, setResult] = useState<RunResult | null>(null);
  const [prev, setPrev] = useState<RunResult | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const resultRef = useRef<HTMLDivElement>(null);

  const feature = useMemo(() => ({ description: desc, jurisdictions: juris, triggers: trigs }), [desc, juris, trigs]);
  const execute = (c = corpus, o = overrides, f = fabricate) => { const r = run(feature, c, { fabricate: f, overrides: o }); setPrev(result); setResult(r); return r; };
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const inject = (id: string) => {
    const a = AMENDMENTS.find((x) => x.id === id)!;
    const next = applyAmendment(corpus, a); setCorpus(next);
    const before = result; const r = execute(next);
    const changed = before ? r.spec.filter((s) => before.spec.find((p) => p.id === s.id)?.requirement !== s.requirement).map((s) => s.id) : [];
    setLog((l) => [`Amendment ${a.id} injected → specs re-evaluated. Changed: ${changed.join(", ") || "none"}`, ...l]);
  };
  const requestOverride = () => {
    if (!overrideText.trim()) return;
    if (RIGHTS_KEYWORDS.test(overrideText)) { const o = [...overrides, overrideText]; setOverrides(o); execute(corpus, o); }
    else setLog((l) => [`Override noted (no mandatory right affected): ${overrideText}`, ...l]);
    setOverrideText("");
  };
  const text = (c: Citation) => corpus.sections.find((s) => s.id === c.sectionId);
  const changedIds = new Set(result && prev ? result.spec.filter((s) => prev.spec.find((p) => p.id === s.id)?.requirement !== s.requirement).map((s) => s.id) : []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <header className="mb-6 border-b border-border pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-brass">Compliance engineering workbench</p>
        <h1 className="mt-2 text-4xl font-bold md:text-6xl">Lex<span className="text-brass">Forge</span></h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">Maps a product feature against multiple regulatory frameworks, proves direct conflicts with verbatim statute citations, and drafts a compliant architecture.</p>
      </header>
      <div role="note" className="mb-8 border-l-4 border-brass bg-card p-4 text-sm">
        <strong className="text-brass">Disclaimer.</strong> Outputs are compliance-engineering drafts, not formal legal counsel. Have qualified lawyers in each jurisdiction review before relying on them. Mandatory statutory rights (e.g. erasure, breach-notification windows) are never modified or omitted for business convenience.
      </div>

      <section className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4 rounded border border-border bg-card p-5">
          <h2 className="text-xl">1 · Proposed feature</h2>
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={4} className="w-full rounded border border-input bg-background p-3 text-sm" />
          <div><p className="mb-2 font-mono text-xs uppercase text-muted-foreground">Jurisdictions</p>
            <div className="flex flex-wrap gap-2">{JURIS.map(([j, n]) => <button key={j} onClick={() => setJuris(toggle(juris, j))} className={`rounded border px-3 py-1 font-mono text-xs ${juris.includes(j) ? "border-brass bg-brass text-primary-foreground" : "border-border text-muted-foreground"}`}>{j} · {n}</button>)}</div></div>
          <div><p className="mb-2 font-mono text-xs uppercase text-muted-foreground">Feature characteristics</p>
            {TRIGS.map(([t, l]) => <label key={t} className="flex items-center gap-2 py-1 text-sm"><input type="checkbox" checked={trigs.includes(t)} onChange={() => setTrigs(toggle(trigs, t))} className="accent-brass" />{l}</label>)}</div>
          <button onClick={() => { execute(); setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth" }), 50); }} className="w-full rounded bg-primary py-3 font-semibold text-primary-foreground hover:opacity-90">Run multi-agent analysis</button>
        </div>
        <div className="space-y-4 rounded border border-border bg-card p-5">
          <h2 className="text-xl">2 · Mid-run injections</h2>
          {AMENDMENTS.map((a) => <button key={a.id} disabled={!result || corpus.applied.includes(a.id)} onClick={() => inject(a.id)} className="block w-full rounded border border-border p-3 text-left text-sm hover:border-brass disabled:opacity-40">{a.label}</button>)}
          <div className="border-t border-border pt-4">
            <p className="mb-2 text-sm">Business override request</p>
            <div className="flex gap-2"><input value={overrideText} onChange={(e) => setOverrideText(e.target.value)} placeholder="e.g. extend breach window to 30 days" className="min-w-0 flex-1 rounded border border-input bg-background px-3 text-sm" /><button disabled={!result} onClick={requestOverride} className="rounded border border-brass px-3 py-2 text-sm text-brass disabled:opacity-40">Submit</button></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={fabricate} onChange={(e) => { setFabricate(e.target.checked); if (result) execute(corpus, overrides, e.target.checked); }} className="accent-brass" />Test: inject a fabricated citation</label>
          {log.length > 0 && <ul className="space-y-1 font-mono text-xs text-muted-foreground">{log.map((l, i) => <li key={i}>› {l}</li>)}</ul>}
        </div>
      </section>

      {result && <div ref={resultRef} className="mt-10 space-y-8">
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded border p-4 ${result.status === "PASS" ? "border-success" : "border-destructive"}`}>
          <div><p className="font-mono text-xs uppercase text-muted-foreground">Run status · corpus {result.corpusVersion}</p>
            <p className={`text-2xl font-serif ${result.status === "PASS" ? "text-success" : "text-destructive"}`}>{result.status === "PASS" ? "PASS — all claims cited verbatim" : "AUTOMATIC FAILURE"}</p></div>
          <p className="font-mono text-sm">{result.verifications.filter((v) => v.ok).length}/{result.verifications.length} citations verified</p>
        </div>
        {(result.rightsViolations.length > 0 || result.verifications.some((v) => !v.ok)) && <ul className="space-y-1 rounded border border-destructive bg-card p-4 text-sm text-destructive">
          {result.verifications.filter((v) => !v.ok).map((v, i) => <li key={i}>✗ Fabricated citation [{v.citation.sectionId}] "{v.citation.quote}" — {v.reason}</li>)}
          {result.rightsViolations.map((v, i) => <li key={`r${i}`}>⛔ {v}</li>)}</ul>}

        <section><h2 className="mb-3 text-2xl">Agent trace</h2>
          <ol className="space-y-1 rounded border border-border bg-card p-4 font-mono text-xs">{result.trace.map((t, i) => <li key={i}><span className="text-brass">[{t.agent}]</span> {t.message}</li>)}</ol></section>

        <section><h2 className="mb-3 text-2xl">Conflict matrix</h2>
          {result.conflicts.length === 0 ? <p className="text-muted-foreground">No direct conflicts for this configuration.</p> :
          <div className="space-y-4">{result.conflicts.map((c) => <article key={c.id} className="rounded border border-border bg-card p-4">
            <p className="font-mono text-xs text-brass">{c.id} · {c.type}</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">{[c.a, c.b].map((o) => <blockquote key={o.id} className="border-l-2 border-brass pl-3 text-sm"><p className="font-semibold">{o.section.framework} {o.section.ref} <span className="font-normal text-muted-foreground">· {o.section.jurisdiction}</span></p><p className="mt-1 italic">"{o.quote}"</p></blockquote>)}</div>
            <ol className="mt-3 space-y-1 text-sm text-muted-foreground">{c.proof.map((p, i) => <li key={i}>{p}</li>)}</ol>
            <p className="mt-3 rounded bg-muted p-3 text-sm"><strong className="text-success">Workaround:</strong> {c.workaround}</p>
          </article>)}</div>}</section>

        <section><h2 className="mb-3 text-2xl">Architecture & policy specification</h2>
          <div className="space-y-3">{result.spec.map((s) => <div key={s.id} className={`rounded border bg-card p-4 ${changedIds.has(s.id) ? "border-brass" : "border-border"}`}>
            <p className="font-mono text-xs text-brass">{s.id}{changedIds.has(s.id) && " · RE-EVALUATED"}</p><p className="mt-1 text-sm">{s.requirement}</p>
            <p className="mt-2 font-mono text-xs text-muted-foreground">{s.citations.map((c) => { const sec = text(c); return sec ? `${sec.framework} ${sec.ref}` : `[unknown ${c.sectionId}]`; }).join(" · ")}</p></div>)}</div></section>

        <section><h2 className="mb-3 text-2xl">Retrieved statute corpus</h2>
          <div className="grid gap-3 md:grid-cols-2">{corpus.sections.filter((s) => result.obligations.some((o) => o.sectionId === s.id)).map((s) => <div key={s.id} className="rounded border border-border bg-card p-4 text-sm"><p className="font-semibold">{s.framework} {s.ref} — {s.title} {s.mandatoryRight && <span className="ml-1 font-mono text-xs text-brass">MANDATORY RIGHT</span>}</p><p className="font-mono text-xs text-muted-foreground">v{s.version}</p><p className="mt-2 text-muted-foreground">{s.text}</p></div>)}</div></section>
      </div>}
    </div>
  );
}
