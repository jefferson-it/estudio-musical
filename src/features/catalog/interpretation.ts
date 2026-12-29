export interface CatalogInterpretation {
  schemaVersion: 1;
  hymnId: string;
  events: unknown[];
  voiceMap?: unknown;
}
export function parseCatalogInterpretation(input: unknown, expectedHymnId: string): CatalogInterpretation {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new Error('Interpretation JSON inválido: objeto esperado.');
  }
  const value = input as Record<string, unknown>;
  if (value.schemaVersion !== 1 || value.hymnId !== expectedHymnId || !Array.isArray(value.events)) {
    throw new Error('Interpretation JSON inválido: schemaVersion, hymnId ou events incompatível.');
  }
  return {
    schemaVersion: 1,
    hymnId: expectedHymnId,
    events: value.events,
    ...(value.voiceMap === undefined ? {} : { voiceMap: value.voiceMap }),
  };
}
