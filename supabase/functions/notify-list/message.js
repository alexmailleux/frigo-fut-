// Texte de la notification (fonction pure, testée par scripts/test-push.mjs).

/** Noms reçus du téléphone : chaînes courtes, sans retour à la ligne, sans doublon. */
export function cleanNames(raw) {
  if (!Array.isArray(raw)) return [];
  const names = raw
    .filter((n) => typeof n === "string")
    .map((n) => n.replace(/\s+/g, " ").trim().slice(0, 60))
    .filter(Boolean);
  return [...new Set(names)].slice(0, 50);
}

/** « Alex a ajouté : lait, œufs et 2 autres » */
export function addedMessage(who, names) {
  const lower = names.map((n) => n.charAt(0).toLocaleLowerCase("fr") + n.slice(1));
  let list;
  if (lower.length === 1) list = lower[0];
  else if (lower.length <= 3) list = `${lower.slice(0, -1).join(", ")} et ${lower.at(-1)}`;
  else list = `${lower.slice(0, 2).join(", ")} et ${lower.length - 2} autres`;
  return `${who} a ajouté : ${list}`;
}
