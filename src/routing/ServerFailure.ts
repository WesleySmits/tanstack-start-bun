export class ServerFailure extends Error {
  public constructor(public readonly reference?: string) {
    super('The request could not be completed.');
    this.name = 'ServerFailure';
  }
}
