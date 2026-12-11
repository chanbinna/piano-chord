import { createClient, SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** 환경 변수가 없으면 null (기능 요청 페이지가 안내 문구를 보여줌) */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;

export type FeatureRequest = {
  id: number;
  name: string | null;
  body: string;
  created_at: string;
};
