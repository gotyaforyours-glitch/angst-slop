const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="6" fill="#070608"/>
  <path d="M10 5h9l5 5v17H10z" fill="#2d2038" stroke="#b8b8c7" stroke-width="1.7" stroke-linejoin="round"/>
  <path d="M19 5v5h5" fill="none" stroke="#b8b8c7" stroke-width="1.7" stroke-linejoin="round"/>
  <path d="M13 16h10M13 21h7" stroke="#d7d7e2" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

export function GET() {
  return new Response(icon, {
    headers: {
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Type": "image/svg+xml",
    },
  });
}
