import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";

const { Pool } = pg;

// Use local PostgreSQL database for development
const localDatabaseUrl = process.env.DATABASE_URL || 
  `postgresql://${process.env.PGUSER}:${process.env.PGPASSWORD}@${process.env.PGHOST}:${process.env.PGPORT}/${process.env.PGDATABASE}`;

if (!localDatabaseUrl) {
  throw new Error(
    "Database connection details must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: localDatabaseUrl });
export const db = drizzle(pool, { schema });