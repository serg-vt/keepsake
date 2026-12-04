// Central place for configuration.
// Values come from environment variables (loaded from server/.env in dev),
// with sensible defaults so the app runs out of the box.

export const config = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
}
