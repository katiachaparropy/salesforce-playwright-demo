/** Reads a required environment variable and fails with an actionable message (never prints values). */
export function requireEnv(name: 'SF_INSTANCE_URL' | 'SF_CLIENT_ID' | 'SF_CLIENT_SECRET' | 'SF_USERNAME' | 'SF_JWT_PRIVATE_KEY'): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Set it in .env (local) or as a GitHub Actions secret (CI). See .env.example.`,
    );
  }
  if (name === 'SF_INSTANCE_URL') return value.replace(/\/+$/, '');
  // A PEM key pasted into a one-line .env file uses literal \n sequences.
  if (name === 'SF_JWT_PRIVATE_KEY') return value.replace(/\\n/g, '\n');
  return value;
}
