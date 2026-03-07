export const sanitizeFilename = (input: string, maxLength = 80): string => {
  return (
    input
      .normalize('NFKD') // split accented characters
      .replace(/[\u0300-\u036f]/g, '') // remove accent marks
      .toLowerCase()
      .replace(/['’"]/g, '') // remove quotes
      .replace(/[^a-z0-9]+/g, '_') // non-alnum → _
      .replace(/_+/g, '_') // collapse ___
      .replace(/^_|_$/g, '') // trim _
      .slice(0, maxLength) || // hard cap length
    'asset'
  ); // never empty
};

export const normalize = (s: string) => {
  return s.trim().toLowerCase();
};
