import { defineConfig } from "drizzle-kit";
import { resolveDatabaseUrl } from "./server/database-url";

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: resolveDatabaseUrl(),
  },
});
