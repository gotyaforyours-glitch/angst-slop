/** Author's character art, hidden until the reader asks for it. No JS needed. */
export function StoryVision({ url, title }: { url?: string; title: string }) {
  if (!url) return null;
  return (
    <details className="story-vision">
      <summary>
        <span aria-hidden="true">✦</span> Author&apos;s vision of the characters
      </summary>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={`The author's vision of the characters in ${title}`} loading="lazy" />
    </details>
  );
}
