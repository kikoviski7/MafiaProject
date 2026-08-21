import type { GameSet } from "../types/game";

type Props = {
  sets: GameSet[];
  selectedId: string;
  onSelect: (id: string) => void;
};

export function SetPicker({ sets, selectedId, onSelect }: Props) {
  return (
    <div className="set-grid">
      {sets.map((set) => {
        const active = set.id === selectedId;
        return (
          <button
            key={set.id}
            type="button"
            className={`set-card ${active ? "is-active" : ""}`}
            onClick={() => onSelect(set.id)}
          >
            <div className="set-card__meta">
              <span className="set-card__version">v{set.version}</span>
              <span className="set-card__unique">
                {set.uniqueRoles ? "unique roles" : "po sedištu"}
              </span>
            </div>
            <h3>{set.name}</h3>
            <p>{set.description}</p>
            <div className="set-card__tags">
              {set.inspiredBy.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </button>
        );
      })}
    </div>
  );
}
