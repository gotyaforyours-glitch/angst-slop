/**
 * "Listen with this chapter": a small card that embeds the author's song pick
 * from Spotify or Apple Music. Nothing autoplays; the reader presses play.
 * Unknown links fall back to a plain link with the "Song — Artist" label.
 */
export function ChapterSong({ url, label }: { url?: string; label?: string }) {
  if (!url && !label) return null;
  const embed = url ? embedFor(url) : undefined;
  return (
    <aside className="chapter-song" aria-label="Song for this chapter">
      <p className="chapter-song-eyebrow">listen with this chapter</p>
      {embed ? (
        <iframe
          className={`chapter-song-frame is-${embed.kind}`}
          src={embed.src}
          title={label ? `Song: ${label}` : "Song for this chapter"}
          height={embed.height}
          loading="lazy"
          allow="autoplay *; encrypted-media *; clipboard-write; fullscreen; picture-in-picture"
          sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
        />
      ) : url ? (
        <a className="chapter-song-link" href={url} target="_blank" rel="noreferrer">
          ♪ {label || "Open the song"}
        </a>
      ) : (
        <p className="chapter-song-link">♪ {label}</p>
      )}
    </aside>
  );
}

export function embedFor(raw: string):
  | { kind: "spotify" | "apple"; src: string; height: number }
  | undefined {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return undefined;
  }
  if (url.hostname === "open.spotify.com") {
    const match = url.pathname.match(/(track|album|playlist|episode)\/([A-Za-z0-9]+)/);
    if (!match) return undefined;
    return {
      kind: "spotify",
      src: `https://open.spotify.com/embed/${match[1]}/${match[2]}`,
      height: match[1] === "track" ? 152 : 352,
    };
  }
  if (url.hostname === "music.apple.com" || url.hostname === "embed.music.apple.com") {
    const isSong = url.searchParams.has("i") || url.pathname.includes("/song/");
    return {
      kind: "apple",
      src: `https://embed.music.apple.com${url.pathname}${url.search}`,
      height: isSong ? 175 : 450,
    };
  }
  return undefined;
}
