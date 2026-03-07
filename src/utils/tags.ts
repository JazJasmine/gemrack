export const parseTags = (tagsRaw?: string): string[] => {
  if (!tagsRaw) return [];
  return [
    ...new Set(
      tagsRaw
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
};
