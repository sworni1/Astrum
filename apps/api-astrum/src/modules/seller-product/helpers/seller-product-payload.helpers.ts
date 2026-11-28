export const changedFieldNames = (
  incoming: Record<string, unknown>,
  stored: Record<string, unknown>,
): string[] =>
  Object.keys(incoming).filter(
    (key) =>
      key !== "updatedAt" &&
      JSON.stringify(incoming[key]) !== JSON.stringify(stored[key]),
  );
