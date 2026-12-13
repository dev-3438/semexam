export type RuntimeEnvironment = 'development' | 'test' | 'production';

export function getSessionCookieOptions(environment: RuntimeEnvironment, ttlDays: number) {
  const isProduction = environment === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: (isProduction ? 'none' : 'lax') as 'none' | 'lax',
    path: '/',
    maxAge: ttlDays * 24 * 60 * 60 * 1000
  };
}
