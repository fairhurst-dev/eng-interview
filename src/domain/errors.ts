export class ProviderAuthError extends Error {
  constructor(message = "The provider rejected the supplied API key") {
    super(message);
    this.name = "ProviderAuthError";
  }
}

export class ProviderUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderUnavailableError";
  }
}
