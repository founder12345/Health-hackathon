/** Flat SVG stand-in shown while the 3D scene loads or if WebGL is unavailable. */
export function EliasFallback() {
  return (
    <svg className="elias-fallback" viewBox="0 0 220 290" role="presentation">
      <path d="M22 290c0-62 26-98 88-104 62 6 88 42 88 104z" fill="#e6eef1" />
      <path d="M92 186l18 40 18-40z" fill="#2f6b64" />
      <rect x="99" y="150" width="22" height="36" rx="10" fill="#e2b597" />
      <ellipse cx="110" cy="112" rx="44" ry="54" fill="#e2b597" />
      <path d="M66 104c0-34 20-50 44-50s44 16 44 50c-6-16-20-26-44-26s-38 10-44 26z" fill="#d3d6d6" />
      <rect x="83" y="108" width="22" height="16" rx="7" fill="none" stroke="#3d4f4c" strokeWidth="2.5" />
      <rect x="115" y="108" width="22" height="16" rx="7" fill="none" stroke="#3d4f4c" strokeWidth="2.5" />
      <path d="M100 141q10 6 20 0" stroke="#b8776a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <rect x="62" y="214" width="96" height="62" rx="5" fill="#fbf9f2" stroke="#3f6259" strokeWidth="4" />
      <line x1="110" y1="216" x2="110" y2="274" stroke="#d6d2c4" strokeWidth="2" />
    </svg>
  );
}
