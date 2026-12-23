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
          background: "#1B1147",
          borderRadius: "40px",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 18,
            right: 22,
            width: 18,
            height: 18,
            borderRadius: 999,
            background: "#2EE6C5",
            opacity: 0.35,
          }}
        />
        <div
          style={{
            position: "relative",
            width: 112,
            height: 112,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Bow */}
          <div
            style={{
              position: "absolute",
              top: 2,
              left: 28,
              width: 24,
              height: 22,
              borderRadius: "16px 16px 4px 16px",
              background: "#FF3D81",
              transform: "rotate(-18deg)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 2,
              right: 28,
              width: 24,
              height: 22,
              borderRadius: "16px 16px 16px 4px",
              background: "#FF3D81",
              transform: "rotate(18deg)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 16,
              left: 50,
              width: 12,
              height: 12,
              borderRadius: 999,
              background: "#FF5A97",
            }}
          />

          {/* Lid */}
          <div
            style={{
              position: "absolute",
              top: 28,
              left: 6,
              width: 100,
              height: 22,
              borderRadius: 10,
              background: "#FFC34D",
              display: "flex",
            }}
          />

          {/* Box body */}
          <div
            style={{
              position: "absolute",
              top: 46,
              left: 12,
              width: 88,
              height: 58,
              borderRadius: 12,
              background: "#FFB627",
              display: "flex",
            }}
          />

          {/* Vertical ribbon */}
          <div
            style={{
              position: "absolute",
              top: 28,
              left: 48,
              width: 16,
              height: 76,
              background: "#FF3D81",
              borderRadius: 4,
              display: "flex",
            }}
          />

          {/* Horizontal ribbon */}
          <div
            style={{
              position: "absolute",
              top: 52,
              left: 6,
              width: 100,
              height: 16,
              background: "#FF3D81",
              borderRadius: 4,
              display: "flex",
            }}
          />

          {/* Ribbon center highlight */}
          <div
            style={{
              position: "absolute",
              top: 52,
              left: 48,
              width: 16,
              height: 16,
              background: "#FF6FA0",
              display: "flex",
            }}
          />
        </div>

        {/* Teal accent */}
        <div
          style={{
            position: "absolute",
            right: 32,
            bottom: 34,
            width: 12,
            height: 12,
            background: "#2EE6C5",
            transform: "rotate(45deg)",
            borderRadius: 2,
            display: "flex",
          }}
        />
      </div>
    ),
    {
      ...size,
    },
  );
}
