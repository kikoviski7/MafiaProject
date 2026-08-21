import type { GameSet } from "../types/game";

type Props = { set: GameSet };

export function SetOverview({ set }: Props) {
  return (
    <div className="overview">
      <section>
        <h3>Struktura seta</h3>
        <dl className="kv">
          <div>
            <dt>Naratori</dt>
            <dd>{set.narratorCount}</dd>
          </div>
          <div>
            <dt>Dodela uloga</dt>
            <dd>
              {set.roleAssignment === "pre_game" ? "pre partije" : "tokom partije"}
            </dd>
          </div>
          <div>
            <dt>Prozivanje</dt>
            <dd>
              {set.uniqueRoles
                ? "po imenu uloge"
                : "po poziciji / sedištu"}
            </dd>
          </div>
          <div>
            <dt>Uloga na smrti</dt>
            <dd>{set.publicInfo.revealRoleOnDeath ? "javna" : "skrivena"}</dd>
          </div>
          <div>
            <dt>Lista uloga</dt>
            <dd>{set.publicInfo.roleListPublic ? "javna" : "privatna"}</dd>
          </div>
        </dl>
      </section>

      <section>
        <h3>Timovi</h3>
        <ul className="plain-list">
          {set.teams.map((t) => (
            <li key={t.id}>
              <strong>{t.name}</strong> — {t.winCondition}
              {t.allowsDraw ? " (draw moguć)" : ""}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Faze</h3>
        <ol className="phase-list">
          {set.phases
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((p) => (
              <li key={p.id}>
                <strong>{p.name}</strong>
                {p.turnBased ? " · turn-based" : ""}
                {p.onEnd ? <span className="muted"> — {p.onEnd}</span> : null}
              </li>
            ))}
        </ol>
      </section>

      <section>
        <h3>Uloge</h3>
        <div className="role-list">
          {set.roles.map((role) => {
            const team = set.teams.find((t) => t.id === role.teamId);
            const actions = role.actionIds
              .map((id) => set.actions.find((a) => a.id === id)?.name)
              .filter(Boolean);
            return (
              <article key={role.id} className="role-card">
                <header>
                  <h4>{role.name}</h4>
                  <span>{team?.name}</span>
                </header>
                <p className="muted">{role.description}</p>
                <p className="prompt">„{role.narratorPrompt}”</p>
                {actions.length > 0 ? (
                  <p className="actions-line">
                    Akcije: {actions.join(", ")}
                  </p>
                ) : (
                  <p className="actions-line">Bez noćne akcije</p>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section>
        <h3>Akcije (atomi / combo)</h3>
        <div className="action-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ime</th>
                <th>Vrste</th>
                <th>Prio</th>
                <th>Napad?</th>
                <th>Trajanje</th>
                <th>Faza</th>
              </tr>
            </thead>
            <tbody>
              {set.actions.map((a) => (
                <tr key={a.id}>
                  <td>{a.name}</td>
                  <td>{a.kinds.join(" + ")}</td>
                  <td>{a.priority}</td>
                  <td>
                    {a.isAttack
                      ? `da (${a.attackPower ?? 1})`
                      : a.defensePower
                        ? `odbrana ${a.defensePower}`
                        : "ne"}
                  </td>
                  <td>{a.duration}</td>
                  <td>{a.phases.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
