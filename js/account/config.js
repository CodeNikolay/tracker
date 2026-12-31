/*
 * The Supabase project that keeps the accounts and their entries. Its tables and rules are in
 * supabase/schema.sql.
 *
 * This key is meant to be public. What somebody may read or write is decided by the rules in the
 * database. The secret key of the project must never be in this repository.
 */

const SUPABASE_URL = 'https://bdqeqaneoixprckzpjcv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_lSzQ9zlLGMXcnS2ZUSwomA_j0WVhG85';

const MIN_PASSWORD_LENGTH = 8;
