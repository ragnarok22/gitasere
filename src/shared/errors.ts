export const ERROR_MESSAGES = {
  invalid_username: 'Ese username no tiene pinta de ser de GitHub. Revísalo, asere.',
  user_not_found: 'No encontramos a nadie con ese username. ¿Seguro que está bien escrito?',
  not_a_user: 'Eso es una organización. GitAsere solo hace resúmenes de personas.',
  rate_limited: 'Hay tremenda cola ahora mismo. Espera un momentico y vuelve a intentarlo.',
  upstream: 'GitHub no está respondiendo bien. Prueba otra vez en un rato.',
  misconfigured: 'El servidor no tiene configurado el acceso a GitHub.',
  render_busy: 'El estudio de video está lleno. Prueba en unos minutos.',
  render_failed: 'Se nos trabó el video. Inténtalo otra vez.',
  not_found: 'Ese video ya no está disponible. Genéralo de nuevo.',
  session_expired: 'Conecta tu GitHub para ver tu año con los repos privados.',
  not_installed: 'Falta elegir qué repos privados quieres compartir.',
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export const ERROR_STATUS: Record<ErrorCode, number> = {
  invalid_username: 400,
  user_not_found: 404,
  not_a_user: 422,
  rate_limited: 429,
  upstream: 502,
  misconfigured: 500,
  render_busy: 503,
  render_failed: 500,
  not_found: 404,
  session_expired: 401,
  not_installed: 409,
};

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly detail?: string,
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = 'AppError';
  }
}
