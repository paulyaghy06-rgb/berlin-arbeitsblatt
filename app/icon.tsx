import { ImageResponse } from "next/og";

export const size = {
  width: 64,
  height: 64,
};
export const contentType = "image/png";

export default function Icon() {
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
          borderRadius: 14,
          border: "2px solid #E5E0D5",
        }}
      >
        <svg width="48" height="48" viewBox="0 0 64 64" fill="none">
          <path
            d="M20 15V45H41"
            stroke="#141A1D"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M40 39.5L53 45L40 50.5V39.5Z" fill="#0F4C5C" />
          <circle cx="20" cy="15" r="4.4" fill="#C68B2C" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
