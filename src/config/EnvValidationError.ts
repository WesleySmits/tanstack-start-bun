export class EnvValidationError extends Error {
  public constructor(public readonly problems: string[]) {
    super('Invalid server configuration');
  }
}
