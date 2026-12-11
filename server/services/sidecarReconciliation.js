/**
 * Archive les comptes d'un provider sidecar qui ne figurent plus dans un
 * export complet et réussi. Ne jamais appeler après un run partiel ou une
 * erreur : un export incomplet ne prouve pas qu'un compte a disparu.
 */
export const archiveMissingSidecarAccounts = ({
  repository,
  userId,
  provider,
  connectionId = null,
  seenExternalIds,
}) => {
  const seen =
    seenExternalIds instanceof Set
      ? seenExternalIds
      : new Set(seenExternalIds || []);
  let archived = 0;

  for (const account of repository.listAccounts(userId)) {
    if (account.provider !== provider) continue;
    if (connectionId && account.connectionId !== connectionId) continue;
    if (!account.externalId || seen.has(account.externalId)) continue;
    if (account.isArchived) continue;
    repository.updateAccount(account.id, userId, { isArchived: true });
    archived += 1;
  }

  return archived;
};
