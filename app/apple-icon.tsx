import { ImageResponse } from "next/og";

// Home-screen icon for iPhone/iPad: the logo mark as a 180×180 PNG, generated
// at build time from the same drawing as app/icon.svg and the in-app logo.
// Full-bleed orange: iOS rounds the corners itself.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const GLYPH = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 6 16 20">
  <path d="M10 7.5h12a1 1 0 0 1 1 1V24l-2.4-1.6-2.3 1.6-2.3-1.6-2.3 1.6-2.3-1.6L9 24V8.5a1 1 0 0 1 1-1Z" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M12.5 12.5h7M12.5 16h7M12.5 19.5h4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#C2410C" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by ImageResponse, not a page image */}
        <img src={`data:image/svg+xml;utf8,${encodeURIComponent(GLYPH)}`} width={104} height={130} alt="" />
      </div>
    ),
    size,
  );
}
