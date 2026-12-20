/** Chapter photos (journal pages, art), hidden until the reader asks. No JS needed. */
export function ChapterPhotos({ urls, title }: { urls?: string[]; title: string }) {
  if (!urls || urls.length === 0) return null;
  return (
    <details className="story-vision chapter-photos">
      <summary>
        <span aria-hidden="true">✦</span> See the photos{urls.length > 1 ? ` (${urls.length})` : ""}
      </summary>
      <div className="chapter-photos-list">
        {urls.map((url, index) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={url} src={url} alt={`${title}, photo ${index + 1} of ${urls.length}`} loading="lazy" />
        ))}
      </div>
    </details>
  );
}
