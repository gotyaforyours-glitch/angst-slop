import { ImageResponse } from "next/og";

export const alt = "sorecandy";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const displayFontData = fetch(
  "https://fonts.gstatic.com/s/cormorantgaramond/v21/co3umX5slCNuHLi8bLeY9MK7whWMhyjypVO7abI26QOD_s06GnM.ttf",
).then((response) => {
  if (!response.ok) {
    throw new Error("Failed to load sorecandy Open Graph display font.");
  }

  return response.arrayBuffer();
});

export default async function Image() {
  const displayFont = await displayFontData;

  return new ImageResponse(
    (
      <div
        style={{
          background:
            "radial-gradient(circle at 10% 5%, rgba(111, 48, 73, 0.35), transparent 350px), radial-gradient(circle at 84% 2%, rgba(141, 111, 163, 0.22), transparent 360px), linear-gradient(145deg, #08070c, #120d19 48%, #09070d)",
          color: "#efe8ef",
          display: "flex",
          flexDirection: "column",
          fontFamily: "CormorantOG",
          height: "100%",
          padding: "46px 64px 52px",
          width: "100%",
        }}
      >
        <div
          style={{
            alignItems: "center",
            borderBottom: "1px solid rgba(216, 199, 170, 0.24)",
            display: "flex",
            justifyContent: "space-between",
            paddingBottom: 24,
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              lineHeight: 1,
            }}
          >
            <div
              style={{
                color: "#efe8ef",
                fontSize: 45,
                fontWeight: 500,
              }}
            >
              sorecandy
            </div>
            <div
              style={{
                color: "#8d8291",
                fontSize: 19,
                marginTop: 6,
                textTransform: "uppercase",
              }}
            >
              salt air / old wounds
            </div>
          </div>
          <div
            style={{
              alignItems: "center",
              border: "1px solid rgba(216, 199, 170, 0.28)",
              borderRadius: 999,
              color: "#d8c7aa",
              display: "flex",
              fontSize: 21,
              height: 50,
              justifyContent: "center",
              padding: "0 24px",
              textTransform: "uppercase",
            }}
          >
            haunted letterbox
          </div>
        </div>

        <div
          style={{
            alignItems: "center",
            display: "flex",
            flex: 1,
            gap: 58,
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              paddingTop: 18,
              width: 650,
            }}
          >
            <div
              style={{
                color: "#d8c7aa",
                display: "flex",
                fontSize: 24,
                marginBottom: 22,
                textTransform: "uppercase",
              }}
            >
              beautiful ache / preserved softly
            </div>
            <div
              style={{
                color: "#efe8ef",
                display: "flex",
                fontSize: 85,
                fontWeight: 500,
                lineHeight: 0.92,
                width: 640,
              }}
            >
              Stories for the ache that stayed.
            </div>
            <div
              style={{
                color: "#c7b5d8",
                display: "flex",
                fontSize: 30,
                lineHeight: 1.2,
                marginTop: 24,
                width: 620,
              }}
            >
              A home for melancholic light novels, unsent letters, fractured
              romance, salt air, old wounds, and sweetness sharp enough to hurt.
            </div>
            <div
              style={{
                display: "flex",
                gap: 12,
                marginTop: 30,
              }}
            >
              {[
                ["6", "stories preserved"],
                ["11", "letters published"],
                ["30 May 2026", "last ache archived"],
              ].map(([value, label]) => (
                <div
                  key={label}
                  style={{
                    borderTop: "1px solid rgba(216, 199, 170, 0.22)",
                    display: "flex",
                    flexDirection: "column",
                    paddingTop: 12,
                    width: 184,
                  }}
                >
                  <div
                    style={{
                      color: "#efe8ef",
                      fontSize: 34,
                      lineHeight: 1,
                    }}
                  >
                    {value}
                  </div>
                  <div
                    style={{
                      color: "#8d8291",
                      fontSize: 18,
                      marginTop: 6,
                    }}
                  >
                    {label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              border: "1px solid rgba(216, 199, 170, 0.36)",
              borderRadius: 28,
              display: "flex",
              height: 374,
              padding: 22,
              width: 338,
            }}
          >
            <div
              style={{
                background:
                  "linear-gradient(155deg, rgba(216,199,170,.12), rgba(216,199,170,.04) 42%, rgba(111,48,73,.08)), rgba(15, 12, 22, 0.78)",
                border: "1px solid rgba(216, 199, 170, 0.16)",
                borderRadius: 20,
                display: "flex",
                flexDirection: "column",
                height: "100%",
                justifyContent: "space-between",
                padding: "24px 24px 28px",
                width: "100%",
              }}
            >
              <div
                style={{
                  alignItems: "center",
                  alignSelf: "flex-end",
                  background: "#6f3049",
                  borderRadius: "50%",
                  color: "#d8c7aa",
                  display: "flex",
                  fontSize: 44,
                  height: 76,
                  justifyContent: "center",
                  lineHeight: 1,
                  width: 76,
                }}
              >
                *
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <div
                  style={{
                    color: "#efe8ef",
                    display: "flex",
                    flexDirection: "column",
                    fontSize: 48,
                    lineHeight: 0.92,
                    width: 250,
                  }}
                >
                  <div style={{ display: "flex" }}>flowers</div>
                  <div style={{ display: "flex" }}>for a ghost</div>
                </div>
                <div
                  style={{
                    color: "#aaa1af",
                    display: "flex",
                    fontSize: 22,
                    lineHeight: 1.24,
                    marginTop: 18,
                    width: 242,
                  }}
                >
                  Handwritten letters throughout the years that were never
                  sent, yet the ink keeps on spilling.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          data: displayFont,
          name: "CormorantOG",
          style: "normal",
          weight: 500,
        },
      ],
    },
  );
}
