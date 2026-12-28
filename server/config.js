const isProduction = process.env.NODE_ENV === 'production';

module.exports = {
  isProduction,
  /** Web addresses of the client. The first one is used in QR codes. */
  allowedOrigins: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((url) => url.trim().replace(/\/$/, '')),
  /** Requests per address in 15 minutes. */
  rateLimits: {
    all: Number(process.env.RATE_LIMIT) || 300,
    signIn: Number(process.env.SIGN_IN_RATE_LIMIT) || 30
  },
  /** Lets people sign in without proving who they are, to try the sample data. Never on in production. */
  demoLogin: process.env.DEMO_LOGIN === 'true' && !isProduction
};
