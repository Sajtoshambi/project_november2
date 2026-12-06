/** Várt (üzleti) hiba, amit a kliensnek is visszaküldünk. */
export class AppError extends Error {
  constructor(status, message, code) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}
