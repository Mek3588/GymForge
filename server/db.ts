import { createClient } from '@supabase/supabase-js';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from "@shared/schema";

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error(
    "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set. Please connect to Supabase first.",
  );
}

// Create Supabase client for auth and other features
export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Create postgres connection for Drizzle
const connectionString = process.env.DATABASE_URL || `postgresql://postgres:[YOUR-PASSWORD]@db.${process.env.SUPABASE_URL?.split('//')[1]?.split('.')[0]}.supabase.co:5432/postgres`;

const client = postgres(connectionString, { prepare: false });
export const db = drizzle(client, { schema });