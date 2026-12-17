export type DatabaseConfig = { dialect: 'postgres' } & (
  | { uri: string }
  | {
      host: string;
      port: number;
      username: string;
      password: string | undefined;
      database: string;
    }
);

export function readDatabaseConfig(env?: NodeJS.ProcessEnv): DatabaseConfig;
