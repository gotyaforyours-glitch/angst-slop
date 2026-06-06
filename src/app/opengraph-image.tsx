import { ImageResponse } from "next/og";

export const alt = "sorecandy";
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
          background:
            "radial-gradient(circle at 12% 0%, rgba(111, 48, 73, 0.28), transparent 410px), radial-gradient(circle at 88% 8%, rgba(141, 111, 163, 0.22), transparent 380px), linear-gradient(145deg, #08070c, #0f0c16 46%, #09070d)",
          color: "#efe8ef",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          justifyContent: "space-between",
          padding: "54px 70px 58px",
          width: "100%",
        }}
      >
        <div
          style={{
            alignItems: "center",
            borderBottom: "1px solid rgba(216, 199, 170, 0.22)",
            display: "flex",
            justifyContent: "space-between",
            paddingBottom: 30,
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
                fontFamily: "serif",
                fontSize: 46,
                fontWeight: 600,
                letterSpacing: -1,
              }}
            >
              sorecandy
            </div>
            <div
              style={{
                color: "#746b79",
                fontSize: 15,
                fontWeight: 500,
                letterSpacing: 4,
                marginTop: 8,
                textTransform: "uppercase",
              }}
            >
              salt air / old wounds
            </div>
          </div>
          <div
            style={{
              color: "#d8c7aa",
              display: "flex",
              fontSize: 18,
              letterSpacing: 5,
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
            gap: 64,
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              maxWidth: 665,
            }}
          >
            <div
              style={{
                color: "#d8c7aa",
                display: "flex",
                fontSize: 18,
                letterSpacing: 5,
                marginBottom: 32,
                textTransform: "uppercase",
              }}
            >
              beautiful ache / preserved softly
            </div>
            <div
              style={{
                color: "#efe8ef",
                display: "flex",
                fontFamily: "serif",
                fontSize: 98,
                fontWeight: 500,
                letterSpacing: -4,
                lineHeight: 0.9,
              }}
            >
              Stories for the ache that stayed.
            </div>
            <div
              style={{
                color: "#c7b5d8",
                display: "flex",
                fontFamily: "serif",
                fontSize: 34,
                lineHeight: 1.22,
                marginTop: 28,
                maxWidth: 590,
              }}
            >
              A home for melancholic light novels, unsent letters, fractured
              romance, salt air, old wounds, and sweetness sharp enough to hurt.
            </div>
            <div
              style={{
                alignItems: "center",
                display: "flex",
                gap: 10,
                marginTop: 40,
              }}
            >
              {["6 stories preserved", "11 letters published", "last ache archived"].map(
                (item) => (
                  <div
                    key={item}
                    style={{
                      borderTop: "1px solid rgba(216, 199, 170, 0.22)",
                      color: "#aaa1af",
                      display: "flex",
                      fontSize: 18,
                      paddingTop: 13,
                      width: 170,
                    }}
                  >
                    {item}
                  </div>
                ),
              )}
            </div>
          </div>

          <div
            style={{
              background:
                "linear-gradient(155deg, rgba(216,199,170,.12), rgba(216,199,170,.035) 34%, rgba(141,111,163,.06)), rgba(15, 12, 22, 0.76)",
              border: "1px solid rgba(216, 199, 170, 0.34)",
              borderRadius: 28,
              display: "flex",
              flexDirection: "column",
              height: 388,
              justifyContent: "space-between",
              padding: 34,
              position: "relative",
              width: 356,
            }}
          >
            <div
              style={{
                bottom: 18,
                border: "1px solid rgba(216, 199, 170, 0.13)",
                borderRadius: 18,
                display: "flex",
                left: 18,
                position: "absolute",
                right: 18,
                top: 18,
              }}
            />
            <div
              style={{
                alignItems: "center",
                alignSelf: "flex-end",
                background: "#6f3049",
                borderRadius: "50%",
                color: "#d8c7aa",
                display: "flex",
                fontFamily: "serif",
                fontSize: 44,
                height: 82,
                justifyContent: "center",
                width: 82,
              }}
            >
              *
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                position: "relative",
                zIndex: 1,
              }}
            >
              <div
                style={{
                  color: "#efe8ef",
                  display: "flex",
                  fontFamily: "serif",
                  fontSize: 54,
                  letterSpacing: -2,
                  lineHeight: 0.94,
                }}
              >
                flowers
                <br />
                for a ghost
              </div>
              <div
                style={{
                  color: "#aaa1af",
                  display: "flex",
                  fontSize: 20,
                  lineHeight: 1.45,
                  marginTop: 20,
                  maxWidth: 250,
                }}
              >
                Handwritten letters throughout the years that were never sent,
                yet the ink keeps on spilling.
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
