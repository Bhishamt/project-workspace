
// Environment types
export type Environment = 'development' | 'staging' | 'production';
export const NODE_ENV: Environment = (process.env.NODE_ENV as Environment) || 'development';
