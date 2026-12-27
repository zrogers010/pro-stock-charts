"use client";

import type { ShortStrategy } from "@/lib/options/planner-inputs";
import { useEffect, useId, useState, type ReactNode } from "react";

type Scenario<K extends string> = { strategy: ShortStrategy; input: Record<K, string> };
type ScenarioCodec<K extends string> = {
  example(strategy: ShortStrategy): Record<K, string>;
  fragment(scenario: Scenario<K>): string | null;
  read(hash: string): Scenario<K> | null;
};

const inputClass = "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";
const buttonClass = "rounded-lg border border-zinc-700 px-3 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-50";
export const plannerGrid = "grid gap-4 min-[380px]:grid-cols-2";
export const numberFormat = new Intl.NumberFormat("en-US");

export function usePlanner<K extends string>(codec: ScenarioCodec<K>) {
  const [scenario, setScenario] = useState<Scenario<K>>(() => ({ strategy: "put", input: codec.example("put") }));
  const [source, setSource] = useState<"example" | "shared" | "edited">("example");
  const [status, setStatus] = useState("");
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    function load() {
      if (!window.location.hash.startsWith("#v=")) return;
      const restored = codec.read(window.location.hash);
      setShareUrl("");
      if (!restored) {
        setStatus("The scenario link is invalid or unsupported. Inputs were not changed.");
        return;
      }
      setScenario(restored);
      setSource("shared");
      setStatus("Shared inputs loaded. Re-enter any cash or eligible shares for capacity checks.");
    }
    load();
    window.addEventListener("hashchange", load);
    return () => window.removeEventListener("hashchange", load);
  }, [codec]);

  function setField(key: K, value: string) {
    setScenario((previous) => ({ ...previous, input: { ...previous.input, [key]: value } }));
    setSource("edited");
    setShareUrl("");
    setStatus("");
  }

  function reset(strategy = scenario.strategy) {
    if (window.location.hash.startsWith("#v=")) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    setScenario({ strategy, input: codec.example(strategy) });
    setSource("example");
    setShareUrl("");
    setStatus("Hypothetical example restored.");
  }

  async function share() {
    const fragment = codec.fragment(scenario);
    if (!fragment) return;
    const url = new URL(window.location.pathname, window.location.origin);
    url.hash = fragment;
    setShareUrl(url.href);
    try {
      await navigator.clipboard.writeText(url.href);
      setStatus("Scenario link copied.");
    } catch {
      setStatus("Select and copy the scenario link below.");
    }
  }

  return { ...scenario, source, status, shareUrl, setField, reset, share };
}

export function PlannerField({ label, value, onChange, integer = false, hint, error, options }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  integer?: boolean;
  hint?: string;
  error?: string;
  options?: readonly [string, string][];
}) {
  const id = useId();
  const props = {
    id,
    value,
    className: inputClass,
    "aria-invalid": Boolean(error),
    "aria-describedby": error || hint ? `${id}-help` : undefined,
  };
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-zinc-200">{label}</label>
      {options ? (
        <select {...props} onChange={(event) => onChange(event.target.value)}>
          {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      ) : (
        <input {...props} type="text" inputMode={integer ? "numeric" : "decimal"} autoComplete="off"
          maxLength={integer ? 9 : 14} onChange={(event) => onChange(event.target.value)} />
      )}
      {(error || hint) && <p id={`${id}-help`} className={`text-xs ${error ? "text-red-300" : "text-zinc-400"}`}>{error ?? hint}</p>}
    </div>
  );
}

export function PlannerLayout<K extends string>({ form, results, planner, valid, assumptions }: {
  form: ReactNode;
  results: ReactNode;
  planner: ReturnType<typeof usePlanner<K>>;
  valid: boolean;
  assumptions: string;
}) {
  const panel = "min-w-0 space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 sm:p-6";
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section aria-labelledby="planner-inputs" className={panel}>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="planner-inputs" className="text-xl font-semibold text-white">Scenario inputs</h2>
            <span className="rounded-full bg-blue-950 px-2.5 py-1 text-xs font-medium text-blue-200">
              {planner.source === "example" ? "Hypothetical example" : planner.source === "shared" ? "Shared hypothetical scenario" : "Hypothetical scenario"}
            </span>
          </div>
          <p className="mt-2 text-sm text-zinc-400">{assumptions}</p>
        </div>
        <PlannerField label="Strategy" value={planner.strategy} onChange={(value) => planner.reset(value === "call" ? "call" : "put")}
          options={[["put", "Cash-secured put"], ["call", "Covered call"]]} hint="Changing strategy loads its example." />
        {form}
        <div className="space-y-2 border-t border-zinc-800 pt-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={buttonClass} onClick={() => planner.reset()}>Reset example</button>
            <button type="button" className={buttonClass} onClick={planner.share} disabled={!valid}>Copy scenario link</button>
          </div>
          <p className="text-xs leading-relaxed text-zinc-400">Share hypothetical terms only. Available cash and eligible shares aren’t included.</p>
          <p role="status" className="text-sm text-zinc-300">{planner.status}</p>
          {planner.shareUrl && <input readOnly aria-label="Scenario link" className={inputClass} value={planner.shareUrl} onFocus={(event) => event.target.select()} />}
        </div>
      </section>
      <section aria-labelledby="planner-results" className={panel}>
        <h2 id="planner-results" className="text-xl font-semibold text-white">Modeled results</h2>
        {valid ? results : <p className="text-sm text-zinc-300">Correct the highlighted inputs to see your results.</p>}
      </section>
    </div>
  );
}
