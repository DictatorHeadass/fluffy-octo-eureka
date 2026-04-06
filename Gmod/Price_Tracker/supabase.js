// Import the Supabase client
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Initialize Supabase client
const SUPABASE_URL = 'https://jnuqufyzxrqazmrgtcsn.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpudXF1Znl6eHJxYXptcmd0Y3NuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc5NzgxNDYsImV4cCI6MjA3MzU1NDE0Nn0.y69RZiddCtXXV8OS9MQlGwkZCDEVfgZxsmjtlpIOZ5w';

// Create a single supabase client for interacting with your database
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Test the connection
console.log('Supabase client initialized:', supabase !== null);

export { supabase };
