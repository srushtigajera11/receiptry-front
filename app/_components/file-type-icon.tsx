// A document icon that says what the file is: a page with a folded corner and
// a coloured tag with the type (PDF, JPG, PNG), like a file manager shows.
// Photos also get a small picture glyph on the page, so they're easy to spot.
// Works from the content type, the file name, or both (uploads only have a name).

type Kind = { label: string; color: string; image: boolean };

const KINDS: Record<string, Kind> = {
  pdf: { label: "PDF", color: "#B91C1C", image: false },
  jpg: { label: "JPG", color: "#0369A1", image: true },
  png: { label: "PNG", color: "#0369A1", image: true },
};

function kindOf(contentType?: string, filename?: string): Kind {
  if (contentType === "application/pdf") return KINDS.pdf!;
  if (contentType === "image/jpeg") return KINDS.jpg!;
  if (contentType === "image/png") return KINDS.png!;
  const ext = filename?.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return KINDS.pdf!;
  if (ext === "jpg" || ext === "jpeg") return KINDS.jpg!;
  if (ext === "png") return KINDS.png!;
  return { label: (ext && ext.length <= 4 ? ext : "file").toUpperCase(), color: "#57534E", image: false };
}

const SIZES = {
  sm: "h-8 w-[26px]",
  md: "h-11 w-9",
  lg: "h-16 w-[52px]",
} as const;

export default function FileTypeIcon({
  contentType,
  filename,
  size = "sm",
  className = "",
}: {
  contentType?: string;
  filename?: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const kind = kindOf(contentType, filename);
  return (
    <svg viewBox="0 0 32 40" className={`shrink-0 ${SIZES[size]} ${className}`} role="img" aria-label={`${kind.label} file`}>
      {/* page */}
      <path
        d="M5.5 1.5H21L29 9.5V37a1.5 1.5 0 0 1-1.5 1.5h-22A1.5 1.5 0 0 1 4 37V3a1.5 1.5 0 0 1 1.5-1.5Z"
        fill="#FFFFFF"
        stroke="#D6D3D1"
        strokeWidth="1.2"
      />
      {/* folded corner */}
      <path d="M21 1.5V8a1.5 1.5 0 0 0 1.5 1.5H29" fill="#F5F5F4" stroke="#D6D3D1" strokeWidth="1.2" strokeLinejoin="round" />
      {kind.image ? (
        // a small picture: sun and hills
        <g>
          <circle cx="12.5" cy="13" r="2" fill={kind.color} opacity="0.55" />
          <path d="M8 21.5l5-5 3.5 3.5 2.5-2.5 5 4" fill="none" stroke={kind.color} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" opacity="0.7" />
        </g>
      ) : (
        // text lines
        <path d="M9 13h11M9 16.5h14M9 20h9" stroke="#D6D3D1" strokeWidth="1.4" strokeLinecap="round" />
      )}
      {/* type tag */}
      <rect x="1" y="24.5" width="23" height="10" rx="2" fill={kind.color} />
      <text
        x="12.5"
        y="31.9"
        textAnchor="middle"
        fontSize="7"
        fontWeight="700"
        letterSpacing="0.4"
        fill="#FFFFFF"
        fontFamily="var(--font-plex), system-ui, sans-serif"
      >
        {kind.label}
      </text>
    </svg>
  );
}
