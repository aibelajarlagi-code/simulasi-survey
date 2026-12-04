// A type alias (not an interface) so it satisfies Miniflare's JSON binding type.
export type SeedStatement = {
  sql: string;
  params: (string | number | null)[];
};
export function buildSeedStatements(opts: { pin: string }): Promise<SeedStatement[]>;
export function toSqlText(statements: SeedStatement[]): string;
