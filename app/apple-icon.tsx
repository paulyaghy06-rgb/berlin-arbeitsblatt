import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#FAF9F6",
          borderRadius: 36,
          border: "4px solid #E5E0D5",
        }}
      >
        <svg width="136" height="136" viewBox="0 0 64 64" fill="none">
          <path
            d="M20 15V45H41"
            stroke="#141A1D"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M40 39.8L52 45L40 50.2V39.8Z" fill="#0F4C5C" />
          <circle cx="20" cy="15" r="4.4" fill="#C68B2C" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
