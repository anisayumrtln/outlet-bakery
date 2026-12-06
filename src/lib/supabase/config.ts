export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  const isPlaceholder =
    !url ||
    !anonKey ||
    url.includes("PROYEK-ANDA.supabase.co") ||
    anonKey.includes("kunci-anon-publik");

  return {
    url,
    anonKey,
    configured: !isPlaceholder,
  };
}
