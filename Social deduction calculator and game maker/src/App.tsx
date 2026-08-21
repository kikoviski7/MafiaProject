import { useEffect, useMemo, useState } from "react";
import { SAMPLE_SETS, getSet } from "./data/sampleSets";
import { SetPicker } from "./components/SetPicker";
import { SetOverview } from "./components/SetOverview";
import { NarratorSession } from "./components/NarratorSession";
import "./styles/app.css";

type Tab = "overview" | "session";

export default function App() {
  const [setId, setSetId] = useState(SAMPLE_SETS[0].id);
  const [tab, setTab] = useState<Tab>("overview");
  const [sessionKey, setSessionKey] = useState(0);

  const set = useMemo(() => getSet(setId) ?? SAMPLE_SETS[0], [setId]);

  useEffect(() => {
    setSessionKey((k) => k + 1);
  }, [setId]);

  return (
    <div className="app">
      <div className="atmosphere" aria-hidden="true" />

      <header className="hero">
        <p className="brand">Social Deduction</p>
        <h1>Calculator & Game Maker</h1>
        <p className="lede">
          Demo: kombinuj mehanike poznatih igara u <em>set</em>, pa pusti
          naratoru engine da posle noći izračuna smrti, zaštite i informacije.
        </p>
      </header>

      <main>
        <section className="panel">
          <div className="panel__head">
            <h2>1. Izaberi set</h2>
            <p>Set = jedna kombinacija pravila (timovi, faze, uloge, akcije).</p>
          </div>
          <SetPicker
            sets={SAMPLE_SETS}
            selectedId={set.id}
            onSelect={setSetId}
          />
        </section>

        <section className="panel">
          <div className="panel__head row">
            <div>
              <h2>2. {set.name}</h2>
              <p>Pregled pravila ili živa narator sesija sa rezolucijom.</p>
            </div>
            <div className="tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "overview"}
                className={tab === "overview" ? "is-active" : ""}
                onClick={() => setTab("overview")}
              >
                Pregled seta
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "session"}
                className={tab === "session" ? "is-active" : ""}
                onClick={() => setTab("session")}
              >
                Narator / engine
              </button>
            </div>
          </div>

          {tab === "overview" ? (
            <SetOverview set={set} />
          ) : (
            <NarratorSession key={`${set.id}-${sessionKey}`} set={set} />
          )}
        </section>
      </main>

      <footer className="foot">
        Open-source demo · v{set.version} · inspiracija:{" "}
        {set.inspiredBy.join(", ")}
      </footer>
    </div>
  );
}
