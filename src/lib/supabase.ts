import { createClient } from "@supabase/supabase-js"
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
export const supabase = createClient(supabaseUrl, supabaseKey)
// Browser/auth/mutation client intentionally remains unwrapped. Anonymous server reads
// use the server-only public-read shield in ./supabase/public-read-shield.ts.
