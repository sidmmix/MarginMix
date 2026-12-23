import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import { resolveDatabaseUrl } from "./database-url";

neonConfig.webSocketConstructor = ws;

export const pool = new Pool({ connectionString: resolveDatabaseUrl() });
// Storage uses the query builder; Drizzle 1's `schema` option expects
// relational definitions rather than the table declarations in shared/schema.
export const db = drizzle({ client: pool });
