import { ImageResponse } from "next/og";

export const alt = "Angst Slop";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "center",
          background: "#09090d",
          color: "#e4e0e8",
          display: "flex",
          height: "100%",
          justifyContent: "center",
          letterSpacing: 0,
          padding: 72,
          width: "100%",
        }}
      >
        <div
          style={{
            background: "#15131c",
            border: "1px solid #464053",
            display: "flex",
            flexDirection: "column",
            gap: 30,
            height: "100%",
            justifyContent: "space-between",
            padding: 56,
            width: "100%",
          }}
        >
          <div
            style={{
              color: "#b9b3c2",
              display: "flex",
              fontSize: 28,
            }}
          >
            Literary archive
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 22,
            }}
          >
            <div
              style={{
                color: "#e4e0e8",
                display: "flex",
                fontSize: 92,
                lineHeight: 1,
              }}
            >
              Angst Slop
            </div>
            <div
              style={{
                color: "#b9b3c2",
                display: "flex",
                fontSize: 34,
                lineHeight: 1.25,
                maxWidth: 760,
              }}
            >
              Original angst fiction in a quiet, reader-first archive.
            </div>
          </div>
          <div
            style={{
              alignItems: "center",
              display: "flex",
              gap: 18,
            }}
          >
            <div
              style={{
                background: "#6c527a",
                display: "flex",
                height: 12,
                width: 72,
              }}
            />
            <div
              style={{
                background: "#8f93c8",
                display: "flex",
                height: 12,
                width: 72,
              }}
            />
            <div
              style={{
                background: "#d3d0d8",
                display: "flex",
                height: 12,
                width: 72,
              }}
            />
          </div>
        </div>
      </div>
    ),
    size,
  );
}
