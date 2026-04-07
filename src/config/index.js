const _int = (val, def) => (val ? parseInt(val, 10) : def);

export const config = {
  port: _int(process.env.PORT, 3000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  mongo: {
    uri: process.env.MONGODB_URI,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    accessExpires: process.env.JWT_ACCESS_EXPIRES ?? '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpires: process.env.JWT_REFRESH_EXPIRES ?? '7d',
  },
  bcrypt: {
    rounds: _int(process.env.BCRYPT_ROUNDS, 10),
  },
  rateLimit: {
    max: _int(process.env.RATE_LIMIT_MAX, 100),
  },
};
