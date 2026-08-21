import { useMemo, useState } from "react";
import type { GameSet, Player, SubmittedAction } from "../types/game";
import {
  checkWinConditions,
  resolveNight,
} from "../engine/resolveNight";
import { createDemoPlayers } from "../lib/demoParty";

type Props = { set: GameSet };

type NightResult = ReturnType<typeof resolveNight>;

export function NarratorSession({ set }: Props) {
  const [players, setPlayers] = useState<Player[]>(() =>
    createDemoPlayers(set, Math.min(6, Math.max(5, set.roles.length + 1))),
  );
  const [night, setNight] = useState(1);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [result, setResult] = useState<NightResult | null>(null);
  const [showRoles, setShowRoles] = useState(true);

  const roleMap = useMemo(
    () => new Map(set.roles.map((r) => [r.id, r])),
    [set],
  );
  const actionMap = useMemo(
    () => new Map(set.actions.map((a) => [a.id, a])),
    [set],
  );

  const actors = players.filter((p) => {
    if (!p.alive) return false;
    const role = roleMap.get(p.roleId);
    return Boolean(role && role.actionIds.length > 0);
  });

  function resetParty() {
    setPlayers(
      createDemoPlayers(set, Math.min(6, Math.max(5, set.roles.length + 1))),
    );
    setPicks({});
    setResult(null);
    setNight(1);
  }

  function setPick(playerId: string, targetId: string) {
    setPicks((prev) => ({ ...prev, [playerId]: targetId }));
  }

  function runResolution() {
    const submissions: SubmittedAction[] = [];

    for (const actor of actors) {
      const role = roleMap.get(actor.roleId);
      if (!role) continue;
      const actionId = role.actionIds[0];
      const action = actionMap.get(actionId);
      if (!action || action.activation === "passive") continue;

      const targetId = picks[actor.id];
      if (!targetId) continue;

      if (action.kinds.includes("redirect")) {
        const others = players.filter(
          (p) => p.alive && p.id !== actor.id && p.id !== targetId,
        );
        const second = others[0]?.id;
        if (!second) continue;
        submissions.push({
          playerId: actor.id,
          actionId,
          targetIds: [targetId, second],
        });
      } else {
        submissions.push({
          playerId: actor.id,
          actionId,
          targetIds: [targetId],
        });
      }
    }

    const resolution = resolveNight(set, players, submissions);
    setPlayers(resolution.updatedPlayers);
    setResult(resolution);
    setNight((n) => n + 1);
    setPicks({});
  }

  const win = checkWinConditions(set, players);

  return (
    <div className="session">
      <div className="session__toolbar">
        <div>
          <p className="eyebrow">Narator sesija · {set.name}</p>
          <h3>
            Noć {result ? night - 1 : night}{" "}
            <span className="muted">→ rezolucija engine-a</span>
          </h3>
        </div>
        <div className="session__actions">
          <label className="check">
            <input
              type="checkbox"
              checked={showRoles}
              onChange={(e) => setShowRoles(e.target.checked)}
            />
            Prikaži uloge (GM)
          </label>
          <button type="button" className="btn ghost" onClick={resetParty}>
            Nova partija
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={runResolution}
            disabled={win.finished}
          >
            Izračunaj noć
          </button>
        </div>
      </div>

      {win.finished ? (
        <div className="banner win">{win.note}</div>
      ) : (
        <div className="banner info">{win.note}</div>
      )}

      <div className="session__grid">
        <section>
          <h4>Igrači</h4>
          <ul className="player-list">
            {players.map((p) => {
              const role = roleMap.get(p.roleId);
              return (
                <li
                  key={p.id}
                  className={!p.alive ? "is-dead" : undefined}
                >
                  <span className="seat">#{p.seat}</span>
                  <span className="pname">{p.name}</span>
                  {showRoles ? (
                    <span className="prole">{role?.name}</span>
                  ) : null}
                  <span className="pstatus">
                    {!p.alive
                      ? "mrtav"
                      : p.silenced
                        ? "ućutan"
                        : p.placeId}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section>
          <h4>Unos noćnih akcija</h4>
          {set.uniqueRoles ? (
            <p className="muted small">
              Unique roles → prozivanje po ulozi.
            </p>
          ) : (
            <p className="muted small">
              Uloge nisu jedinstvene → prozivanje po sedištu.
            </p>
          )}
          <div className="action-inputs">
            {actors.map((actor) => {
              const role = roleMap.get(actor.roleId)!;
              const action = actionMap.get(role.actionIds[0]);
              const targets = players.filter((p) => {
                if (!p.alive) return false;
                if (!role.targeting.canTargetSelf && p.id === actor.id) {
                  return false;
                }
                if (
                  !role.targeting.canTargetAllies &&
                  p.teamId === actor.teamId &&
                  p.id !== actor.id
                ) {
                  return false;
                }
                return true;
              });

              return (
                <div key={actor.id} className="action-row">
                  <div>
                    <strong>
                      {showRoles ? role.name : `#${actor.seat}`}
                    </strong>{" "}
                    <span className="muted">({actor.name})</span>
                    <div className="prompt tiny">„{role.narratorPrompt}”</div>
                    <div className="muted tiny">
                      {action?.name} · prio {action?.priority}
                    </div>
                  </div>
                  <select
                    value={picks[actor.id] ?? ""}
                    onChange={(e) => setPick(actor.id, e.target.value)}
                    disabled={win.finished}
                  >
                    <option value="">— meta —</option>
                    {targets.map((t) => (
                      <option key={t.id} value={t.id}>
                        #{t.seat} {t.name}
                        {showRoles
                          ? ` (${roleMap.get(t.roleId)?.name})`
                          : ""}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
            {actors.length === 0 ? (
              <p className="muted">Nema živih uloga sa akcijama.</p>
            ) : null}
          </div>
        </section>
      </div>

      {result ? (
        <section className="resolution">
          <h4>Rezultat noći</h4>
          <div className="resolution__cols">
            <div>
              <h5>Javno (second screen)</h5>
              <ul>
                {result.publicSummary.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <div>
              <h5>Privatne poruke</h5>
              <ul>
                {result.privateMessages.map((m, i) => {
                  const p = players.find((x) => x.id === m.playerId);
                  return (
                    <li key={`${m.playerId}-${i}`}>
                      <strong>{p?.name ?? m.playerId}:</strong> {m.text}
                    </li>
                  );
                })}
                {result.privateMessages.length === 0 ? (
                  <li className="muted">Nema privatnih poruka.</li>
                ) : null}
              </ul>
            </div>
            <div>
              <h5>Engine log</h5>
              <ul className="log">
                {result.events.map((e, i) => (
                  <li key={`${e.type}-${i}`}>
                    <span className={`tag tag--${e.type}`}>{e.type}</span>
                    {e.message}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
