/**
 * Writes the message that teaches an AI assistant to manage the list. The
 * details are in the API's guide, so the message stays short and valid when the
 * API changes.
 *
 * @param origin - The site's address, e.g. `https://example.com`.
 */
export function assistantPrompt(origin: string): string {
  return `Je veux que tu gères ma liste de ménage, « Ménage 41 », avec son API.

Lis d’abord son mode d’emploi : ${origin}/api/v1/docs

Garde cette adresse en mémoire pour nos prochaines conversations. Quand je te le demande, ajoute, modifie, déplace, masque ou supprime des tâches et des groupes. Demande-moi toujours confirmation avant de supprimer ou de tout décocher.

Pour commencer, lis la liste et résume-la-moi, sans rien modifier.`;
}
