export type DramaCategory = "serious" | "romance";

export type Dynasty = {
  id: string;
  name: string;
  start_year: number | null;
  end_year: number | null;
  display_order: number;
  context?: string;
  color: string;
};

export type Platform = {
  name: string;
  url: string;
  checked_at: string;
  note?: string;
};

export type Drama = {
  id: string;
  title: string;
  category: DramaCategory;
  douban_rating: number | null;
  douban_rating_count: number | null;
  episode_count: number;
  release_year: number;
  mainEra: string;
  main_period?: string;
  periods: string[];
  time_basis: "recorded" | "approximate" | "unknown";
  story_period?: string;
  sources: string[];
  rating_source?: string;
  rating_date?: string;
  story_start_year: number | null;
  story_end_year: number | null;
  dynasty_id: string;
  polities: string[];
  historical_anchor: string;
  core_tension: string;
  poster_url: string | null;
  thumbnail_url: string | null;
  platforms: Platform[];
};
