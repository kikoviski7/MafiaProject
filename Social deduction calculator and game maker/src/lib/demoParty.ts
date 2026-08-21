import type { GameSet, Player, RoleDef } from "../types/game";

const NAMES = [
  "Ana",
  "Marko",
  "Ivana",
  "Nikola",
  "Jelena",
  "Stefan",
  "Mina",
  "Luka",
  "Sara",
  "Petar",
];

/** Build a playable demo party from set roles (duplicates citizens if needed). */
export function createDemoPlayers(set: GameSet, count = 6): Player[] {
  const roster: RoleDef[] = [];
  const specials = set.roles.filter((r) => r.category !== "vanilla");
  const vanillas = set.roles.filter((r) => r.category === "vanilla");
  const filler = vanillas[0] ?? set.roles[set.roles.length - 1];

  for (const r of specials) roster.push(r);
  while (roster.length < count) {
    roster.push(filler);
  }
  roster.length = count;

  // Shuffle seats
  for (let i = roster.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [roster[i], roster[j]] = [roster[j], roster[i]];
  }

  return roster.map((role, index) => ({
    id: `p${index + 1}`,
    name: NAMES[index] ?? `Igrač ${index + 1}`,
    seat: index + 1,
    roleId: role.id,
    teamId: role.teamId,
    alive: true,
    placeId: "town",
    defense: 0,
    silenced: false,
    blocked: false,
  }));
}
