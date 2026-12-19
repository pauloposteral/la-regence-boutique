export interface TVVideo {
  rotation_group?: string | null;
  poster_url?: string | null;
  fallback_url?: string | null;
  max_duration_seconds?: number | null;
  source_url?: string | null;
  credit?: string | null;
  source_type?: "file" | "youtube";
  youtube_id?: string | null;
  id: string;
  title: string;
  url: string;
  storage_path: string | null;
  sort_order: number;
  active: boolean;
  archived_at: string | null;
  fit: "contain" | "cover";
  /** Additive presentation metadata; NULL/unknown values resolve to safe defaults. */
  transition_profile?: string | null;
  transition_ms?: number | null;
  palette?: string | null;
  protect_qr?: boolean | null;
  protect_text?: boolean | null;
  protect_zoom?: boolean | null;
}

export const TV_BUCKET = "tv-videos";
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export function fileSourceUrl(url: string): string {
  let source = url.trim();
  try { source = new URL(source).href; } catch { /* Relative brand asset. */ }
  return source;
}

/** Source identity, independent of catalog row, title or presentation order. */
export function videoSourceKey(video: TVVideo): string {
  if (video.source_type === "youtube" && video.youtube_id) return `youtube:${video.youtube_id}`;
  return `file:${fileSourceUrl(video.url).split("#")[0]}`;
}

/** Generated asset filenames are not useful catalog titles. Keep readable names. */
// Reject only a recognized generated identifier, optionally followed by
// non-descriptive copy/version markers; keep actual descriptive suffixes.
const technicalUploadName = /^(?:hf[ _-]+\d{8}[ _-]+\d{6}[ _-]+)?(?:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|[0-9a-f]{32})(?:[ _-]+(?:\d+|v\d+|copy|c[oó]pia|final|download)| *\((?:\d+|copy|c[oó]pia)\))*$/i;
export const normalizeUploadTitle = (value: string) => value.trim().replace(/\.(mp4|webm)$/i, "").trim();

export function suggestUploadTitle(fileName: string): string {
  const stem = normalizeUploadTitle(fileName);
  return technicalUploadName.test(stem) ? "" : stem.slice(0, 120);
}

export function validateUploadTitle(title: string): string | null {
  const stem = normalizeUploadTitle(title);
  if (!stem) return "Dê um nome ao vídeo antes de enviar.";
  if (technicalUploadName.test(stem)) return "Use um nome descritivo, não o nome técnico do arquivo.";
  return null;
}

export function validateVideoFile(file: Pick<File, "name" | "type" | "size">): string | null {
  if (!file.size) return "O arquivo está vazio.";
  if (file.size > MAX_VIDEO_BYTES) return "Cada vídeo pode ter até 50 MB.";
  if (!((file.type === "video/mp4" && /\.mp4$/i.test(file.name)) ||
    (file.type === "video/webm" && /\.webm$/i.test(file.name)))) {
    return "Envie um vídeo MP4 ou WebM. Para TVs, prefira MP4 com H.264 e áudio AAC.";
  }
  return null;
}

export function playableVideos(videos: TVVideo[]): TVVideo[] {
  const sources = new Set<string>();
  return videos.filter(video => video.active && !video.archived_at)
    .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id))
    .filter(video => {
      const key = videoSourceKey(video);
      if (sources.has(key)) return false;
      sources.add(key); return true;
    });
}

export function nextUploadOrder(videos: TVVideo[]): number {
  const highest = videos.reduce((order, video) => video.archived_at ? order : Math.max(order, video.sort_order), 0);
  return Math.min(999999, highest + 1);
}

export function nextVideoId(videos: TVVideo[], currentId: string | null, failed = new Set<string>(), seen = new Set<string>()): string | null {
  const playlist = playableVideos(videos);
  const start = playlist.findIndex(video => video.id === currentId);
  const candidates: TVVideo[] = [];
  for (let offset = 1; offset <= playlist.length; offset++) {
    const candidate = playlist[(start + offset) % playlist.length];
    if (!failed.has(candidate.id)) candidates.push(candidate);
  }
  return (candidates.find(video => !seen.has(videoSourceKey(video))) ?? candidates[0])?.id ?? null;
}

/** A finite native duration wins unless the operator sets a shorter TV slot. */
export function playbackDuration(video: TVVideo, nativeDuration: number): number {
  const natural = Number.isFinite(nativeDuration) && nativeDuration > 0 ? nativeDuration : 0;
  const limit = video.max_duration_seconds;
  return limit && limit > 0 ? (natural ? Math.min(natural, limit) : limit) : natural;
}
