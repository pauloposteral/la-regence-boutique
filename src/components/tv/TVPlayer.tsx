import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Maximize, Minimize, Pause, Play, SkipForward, Volume2, VolumeX, RotateCcw, Settings2 } from "lucide-react";
import { playableVideos, videoSourceKey, type TVVideo } from "@/lib/tvPlaylist";
import { createTVShuffle, readTVRound, saveTVRound } from "@/lib/tvShuffle";
import { watchTVWorkerUpdates } from "@/lib/tvWorkerUpdate";
import { createSourceCooldown, shouldRecoverPlayback, type TVPlaybackSnapshot } from "@/lib/tvPlaybackPolicy";

import CinematicStage, { type PlaybackHandle } from "./CinematicStage";

type WebkitElement = HTMLElement & { webkitRequestFullscreen?: () => void };

export default function TVPlayer({ videos, onRefresh, refreshing = false, initialId = null, rememberRotation = false, onSnapshot, operatorPanel }: { videos: TVVideo[]; onRefresh?: () => void | Promise<void>; refreshing?: boolean; initialId?: string | null; rememberRotation?: boolean; /** Observed playback status for the paired-screen heartbeat. */ onSnapshot?: (snapshot: TVPlaybackSnapshot) => void; /** Operator-only extras shown inside the hidden control panel (e.g. pairing). */ operatorPanel?: ReactNode }) {
  const playlist = useMemo(() => playableVideos(videos), [videos]);
  const stage = useRef<HTMLDivElement>(null);
  const media = useRef<PlaybackHandle>(null);
  const lastProgress = useRef(Date.now());
  const hideTimer = useRef<ReturnType<typeof setTimeout>>();
  const [restored] = useState(() => readTVRound(rememberRotation, initialId));
  const [currentId, setCurrentId] = useState<string | null>(restored.lastSource ? null : initialId);
  const seen = useRef(restored.seen);
  const previousSource = useRef(restored.lastSource);
  const lastPreviewSave = useRef<{ preview: string; source: string } | null>(null);
  const [shuffle] = useState(() => createTVShuffle());
  // Failures are scoped to the canonical source, not row/position, so polling,
  // reorders and aliases neither reset nor bypass a cooldown.
  const cooldown = useRef(createSourceCooldown());
  const [cooldownRevision, setCooldownRevision] = useState(0);
  const [reducedEffects, setReducedEffects] = useState(false);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenHint, setFullscreenHint] = useState("");
  const [playback, setPlayback] = useState({seconds:0, duration:0});
  const [notice, setNotice] = useState("");
  const [manualRefreshing, setManualRefreshing] = useState(false);
  // Observed media facts of the selected deck only (never inferred from selection).
  const [mediaActive, setMediaActive] = useState(false);
  const [presented, setPresented] = useState<{ key: string; title: string } | null>(null);
  const [buffering, setBuffering] = useState(false);
  const [compatible, setCompatible] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [lastCompletedId, setLastCompletedId] = useState<string | null>(null);
  const refreshProgramming = async () => {
    if (!onRefresh || refreshing || manualRefreshing) return;
    setManualRefreshing(true);
    setNotice("Atualizando a programação…");
    try {
      await onRefresh();
      cooldown.current.clear(); setCooldownRevision(value => value + 1);
      setNotice("Programação atualizada.");
    } catch {
      setNotice("Não foi possível atualizar. Confira a conexão e tente novamente.");
    } finally { setManualRefreshing(false); }
  };
  // Stable between cooldown changes so the watchdog interval is not reset by progress renders.
  const failed = useMemo(() => {
    const now = Date.now();
    return new Set(playlist.filter(v => cooldown.current.isCooling(videoSourceKey(v), now)).map(v => v.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cooldownRevision signals ref changes.
  }, [playlist, cooldownRevision]);
  const requested = videos.find(v => v.id === currentId && v.active && !v.archived_at);
  const requestedKey = requested && videoSourceKey(requested);
  const retained = playlist.find(v => !failed.has(v.id) && (v.id === currentId || videoSourceKey(v) === requestedKey));
  const fallbackId = retained ? null : shuffle.pick(playlist, currentId, failed, seen.current, previousSource.current);
  const current = retained ?? playlist.find(v => v.id === fallbackId);
  const currentUrl = current?.url;
  const selectedId = current?.id;
  const selectedKey = current && videoSourceKey(current);
  // The outgoing frame stays visible while the selected source prepares. Keep
  // its actual title until onReady confirms that the new frame is presented.
  const displayed = current && presented ? playlist.find(video => videoSourceKey(video) === presented.key) ?? presented : null;
  const retainedId = retained?.id;
  useEffect(() => {
    if (!selectedId || !selectedKey) return;
    if (!retainedId && seen.current.has(selectedKey)) seen.current.clear();
    seen.current.add(selectedKey);
    if (previousSource.current !== selectedKey) {
      previousSource.current = selectedKey;
      // The normal TV keeps its existing rotation policy. Explicit previews
      // persist only a presented frame, not an attempted selection.
      if (rememberRotation && !initialId) saveTVRound(initialId, seen.current, selectedKey, playlist);
    }
    // Retain the first selection across background refreshes and insertions.
    setCurrentId(selectedId);
  }, [selectedId, selectedKey, retainedId, rememberRotation, initialId, playlist]);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControlsVisible(false), 4500);
  }, []);

  const play = useCallback(() => {
    lastProgress.current = Date.now();
    media.current?.play();
  }, []);

  const advance = useCallback((broken = false) => {
    if (broken && media.current?.recover?.()) { lastProgress.current = Date.now(); setCompatible(true); setMediaActive(false); setNotice("Usando a versão compatível deste vídeo."); return; }
    const excluded = new Set(failed);
    if (broken && current) {
      cooldown.current.fail(videoSourceKey(current));
      for (const video of playlist) if (videoSourceKey(video) === videoSourceKey(current)) excluded.add(video.id);
      setCooldownRevision(value => value + 1);
    }
    if (broken) setNotice("Um vídeo não respondeu. Seguindo a programação."); else setNotice("");
    const next = shuffle.pick(playlist, current?.id ?? null, excluded, seen.current);
    const nextVideo = playlist.find(video => video.id === next);
    if (nextVideo) {
      const key = videoSourceKey(nextVideo);
      // All usable sources have had a turn: start another cycle.
      if (seen.current.has(key)) seen.current.clear();
      seen.current.add(key);
    }
    setCurrentId(next);
    if (next && next === current?.id && media.current) {
      media.current.restart();
    }
    lastProgress.current = Date.now();
  }, [current, failed, playlist, shuffle]);

  useEffect(() => {
    lastProgress.current = Date.now();
    setBlocked(false);
    setPlayback({seconds:0,duration:0});
    if (!selectedId) setPresented(null);
    setMediaActive(false); setBuffering(false); setCompatible(false); setDimensions({ width: 0, height: 0 });
  }, [currentUrl, selectedId]);

  const checkPlayback = useRef(() => {});
  checkPlayback.current = () => {
    if (current && shouldRecoverPlayback(current, { paused, blocked, started: mediaActive, idleMs: Date.now() - lastProgress.current })) advance(true);
  };
  useEffect(() => {
    // Progress, controls and catalog renders must not postpone this check.
    const timer = setInterval(() => checkPlayback.current(), 1000);
    return () => clearInterval(timer);
  }, []);

  // Retry each failed source independently when its own cooldown expires. The
  // healthy current source is retained by identity, so it is never restarted.
  useEffect(() => {
    const expiry = cooldown.current.nextExpiry();
    if (expiry === null) return;
    const timer = setTimeout(() => setCooldownRevision(value => value + 1), Math.max(0, expiry - Date.now()) + 10);
    return () => clearTimeout(timer);
  }, [cooldownRevision]);

  // Predict (without consuming cycle state) the item that will follow.
  const upcomingId = current ? shuffle.pick(playlist, current.id, failed, seen.current) : null;
  const upcoming = playlist.find(video => video.id === upcomingId && videoSourceKey(video) !== selectedKey) ?? null;

  const snapshotRef = useRef(onSnapshot); snapshotRef.current = onSnapshot;
  const snapshotState: TVPlaybackSnapshot["state"] = !current ? "idle" : paused ? "paused" : blocked ? "blocked" : "playing";
  const mediaState: TVPlaybackSnapshot["mediaState"] = !current ? (playlist.length ? "error" : "idle")
    : blocked ? "blocked" : !mediaActive ? "starting" : paused ? "paused" : buffering ? "buffering" : "playing";
  const reducedMotion = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const qualityMode: TVPlaybackSnapshot["qualityMode"] = reducedMotion ? "reduced-motion" : compatible || reducedEffects ? "compatible" : "normal";
  const positionSeconds = mediaActive ? playback.seconds : 0;
  useEffect(() => {
    snapshotRef.current?.({ currentId: selectedId ?? null, sourceKey: selectedKey ?? null, state: snapshotState, reducedEffects,
      mediaState, positionSeconds, width: dimensions.width, height: dimensions.height, lastCompletedId, qualityMode });
  }, [selectedId, selectedKey, snapshotState, reducedEffects, mediaState, positionSeconds, dimensions, lastCompletedId, qualityMode]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    stage.current?.focus();
    const update = () => setFullscreen(Boolean(document.fullscreenElement ||
      (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement));
    document.addEventListener("fullscreenchange", update);
    document.addEventListener("webkitfullscreenchange", update);
    return () => {
      document.body.style.overflow = previous;
      clearTimeout(hideTimer.current);
      document.removeEventListener("fullscreenchange", update);
      document.removeEventListener("webkitfullscreenchange", update);
    };
  }, [showControls]);

  useEffect(() => watchTVWorkerUpdates(), []);

  // Best-effort screen wake lock, reacquired after switching back to the TV tab.
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let cancelled = false;
    const acquire = async () => {
      if (document.visibilityState !== "visible" || !("wakeLock" in navigator) || lock && !lock.released) return;
      try {
        const acquired = await navigator.wakeLock.request("screen");
        if (cancelled) await acquired.release(); else lock = acquired;
      } catch { /* Older TVs and power-saving mode may deny wake locks. */ }
    };
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => { cancelled = true; void lock?.release(); document.removeEventListener("visibilitychange", acquire); };
  }, []);

  const toggleFullscreen = async () => {
    setFullscreenHint("");
    try {
      if (document.fullscreenElement) { await document.exitFullscreen(); return; }
      const element = stage.current as WebkitElement | null;
      if (element?.requestFullscreen) await element.requestFullscreen({ navigationUI: "hide" });
      else if (element?.webkitRequestFullscreen) element.webkitRequestFullscreen();
      else { setFullscreenHint("Use o modo tela cheia do navegador da TV."); return; }
      const orientation = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
      void orientation?.lock?.("landscape").catch(() => {});
    } catch { setFullscreenHint("Use o botão de tela cheia do navegador da TV."); }
    if (!paused) play();
  };

  const togglePause = () => {
    lastProgress.current = Date.now();
    setPaused(value => !value);
  };

  const buttonClass = "rounded-full border border-white/25 bg-brown-deep/85 p-3 text-white hover:bg-gold focus-visible:ring-2 focus-visible:ring-gold transition-colors";

  return (
    <div ref={stage} tabIndex={0} aria-label="TV La Régence" className={`fixed inset-0 z-[150] h-[100dvh] w-screen overflow-hidden bg-brown-deep text-white outline-none ${controlsVisible || blocked ? "" : "cursor-none"}`}
      onMouseMove={showControls} onPointerDown={showControls} onFocus={event => { if (event.target !== stage.current) showControls(); }}
      onKeyDown={event => {
        showControls();
        if (event.target !== stage.current) return;
        if (event.key === "Enter" || event.key.toLowerCase() === "f") { event.preventDefault(); void toggleFullscreen(); }
        if (event.key === " ") { event.preventDefault(); togglePause(); }
        if (event.key === "ArrowRight") { event.preventDefault(); advance(); }
        if (event.key.toLowerCase() === "m") setMuted(value => !value);
      }}>
      {current ? (
        <CinematicStage ref={media} video={current} upcoming={upcoming} paused={paused} muted={muted}
          onReducedEffects={setReducedEffects}
          onPaused={() => setPaused(true)} onReady={() => { setPaused(false); setBlocked(false); setMediaActive(true); setBuffering(false); if (selectedKey) setPresented({ key: selectedKey, title: current.title }); lastProgress.current = Date.now(); if (selectedKey) {
            cooldown.current.succeed(selectedKey);
            if (rememberRotation && initialId &&
                (lastPreviewSave.current?.preview !== initialId || lastPreviewSave.current?.source !== selectedKey)) {
              lastPreviewSave.current = { preview: initialId, source: selectedKey };
              saveTVRound(initialId, new Set([...seen.current, selectedKey]), selectedKey, playlist);
            }
          } }}
          onBlocked={() => setBlocked(true)} onEnded={() => { if (mediaActive && current) setLastCompletedId(current.id); advance(); }} onError={() => advance(true)}
          onBuffering={() => setBuffering(true)}
          onMediaInfo={(width, height) => setDimensions(previous => previous.width === width && previous.height === height ? previous : { width, height })}
          onProgress={(seconds = 0, duration = 0) => { lastProgress.current = Date.now(); setBuffering(false); setPlayback({seconds,duration}); }} />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-5 p-8 text-center">
          <img src="/favicon.jpeg" alt="" className="h-24 w-24 rounded-full border border-gold/50 object-cover" />
          <p className="font-display text-4xl lg:text-6xl">La Régence</p>
          <p className="text-gold-light text-lg" role="status">{playlist.length ? "Tentando retomar a programação…" : "Nenhum vídeo ativo na programação."}</p>
          <p className="text-white/60">{playlist.length ? "A reprodução será retomada automaticamente." : "Adicione vídeos em cafelaregence.com.br/video/enviar"}</p>
        </div>
      )}
      {/* An iframe does not bubble pointer events to this stage. Keep a touch and
          keyboard target in our own document without a persistent TV overlay. */}
      <button type="button" aria-label="Mostrar controles da TV" title="Controles da TV"
        onClick={showControls}
        className={`absolute right-4 top-4 z-10 flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-brown-deep/85 text-white transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-gold ${controlsVisible || paused || blocked ? "opacity-100" : "opacity-0"}`}>
        <Settings2 aria-hidden="true" className="h-5 w-5" />
      </button>
      {blocked && <div className="absolute inset-0 flex items-center justify-center bg-brown-deep/60">
        <button className="rounded-full bg-gold px-8 py-5 text-lg text-white" onClick={() => { play(); setPaused(false); }} aria-label="Iniciar reprodução"><Play className="mr-3 inline h-6 w-6" />Iniciar reprodução</button>
      </div>}
      {mediaActive && playback.duration > 0 && (controlsVisible || paused || blocked) && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-white/10" role="progressbar" aria-label="Progresso do vídeo" aria-valuemin={0} aria-valuemax={playback.duration} aria-valuenow={Math.min(playback.seconds, playback.duration)}><div className="h-full bg-gold" style={{width:`${Math.min(100, playback.seconds / playback.duration * 100)}%`}} /></div>}
      <div role="group" aria-label="Controles da TV" className={`absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-3 bg-gradient-to-t from-brown-deep/95 to-transparent p-5 pt-16 transition-opacity duration-300 ${controlsVisible || paused || blocked ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        <div className="mr-auto min-w-0"><p className="text-[10px] uppercase tracking-[.3em] text-gold-light">La Régence · TV</p><p className="mt-1 truncate text-sm text-white/80">{displayed?.title ?? current?.title ?? "Programação"}</p><p className="mt-1 text-xs text-white/60">{current ? `${playlist.length} vídeos · ${paused ? "Pausado" : blocked ? "Aguardando início" : "Aleatório sem repetição"}` : ""}{mediaActive && playback.duration > 0 ? ` · ${Math.floor(playback.seconds)} / ${Math.ceil(playback.duration)} s` : ""}</p>{current && !mediaActive && <p className="mt-1 text-xs text-white/60">{displayed && presented?.key !== selectedKey ? `Preparando: ${current.title}` : "Aguardando o início do vídeo."}</p>}</div>
        {current && <>
          <button className={buttonClass} onClick={togglePause} aria-label={paused ? "Reproduzir" : "Pausar"}>{paused ? <Play /> : <Pause />}</button>
          <button className={buttonClass} onClick={() => advance()} aria-label="Próximo vídeo"><SkipForward /></button>
          <button className={buttonClass} onClick={() => setMuted(value => !value)} aria-label={muted ? "Ativar som" : "Silenciar"}>{muted ? <VolumeX /> : <Volume2 />}</button>
        </>}
        {onRefresh && <button className={buttonClass} disabled={refreshing || manualRefreshing} onClick={() => void refreshProgramming()} aria-label="Atualizar programação"><RotateCcw className={refreshing || manualRefreshing ? "animate-spin" : ""} /></button>}
        <button className={buttonClass} onClick={() => void toggleFullscreen()} aria-label={fullscreen ? "Sair da tela cheia" : "Tela cheia"}>{fullscreen ? <Minimize /> : <Maximize />}</button>
        {notice && <p className="w-full text-sm text-white/70" role="status">{notice}</p>}
        {operatorPanel && <div className="w-full">{operatorPanel}</div>}
        {fullscreenHint && <p className="w-full text-right text-sm" role="status">{fullscreenHint}</p>}
      </div>
    </div>
  );
}
