// The layer the glass panels blur: an ink base with a periwinkle spotlight,
// three slowly drifting aurora blobs, a fading grid and film grain (see
// globals.css). Decorative only (hidden from screen readers).
// Render it inside an element with the "glass" class.
export default function GlassBackdrop() {
  return (
    <div className="glass-backdrop" aria-hidden="true">
      <div className="glass-blob glass-blob-periwinkle -left-32 -top-40" />
      <div className="glass-blob glass-blob-blush -right-40 top-1/4" />
      <div className="glass-blob glass-blob-blue -bottom-56 left-1/4" />
    </div>
  );
}
