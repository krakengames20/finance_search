export const QUESTION_MAX_LENGTH = 20_000;

export function questionError(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return "Enter a research question.";
  if (value.trim().length > QUESTION_MAX_LENGTH) return "Keep the question and appendices within 20,000 characters.";
  return null;
}

// The stored question remains complete; only navigation/map labels are shortened.
export function questionLabel(value: string, maxLength = 180): string {
  const firstLine = value.trim().split(/\r?\n/).find(line => line.trim())?.trim() || "Research question";
  return firstLine.length > maxLength ? firstLine.slice(0, maxLength - 1).trimEnd() + "…" : firstLine;
}
