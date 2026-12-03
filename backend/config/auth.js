export const authCookieName = 'authToken'

const cookieSameSite = process.env.COOKIE_SAME_SITE || 'lax'
const allowedSameSiteValues = ['strict', 'lax', 'none']

if (!allowedSameSiteValues.includes(cookieSameSite)) {
  throw new Error('COOKIE_SAME_SITE must be strict, lax, or none.')
}

export const authCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production' || cookieSameSite === 'none',
  sameSite: cookieSameSite,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
}

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET

  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set to a random value of at least 32 characters.')
  }

  return secret
}
