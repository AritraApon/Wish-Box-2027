import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { loadWish } from "@/lib/wish-store";

export const alt = "উইশ বক্স ২০২৭";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function loadBanglaFont(): Promise<ArrayBuffer> {
  try {
    const fontUrl = new URL("../../../assets/fonts/NotoSansBengali-Bold.ttf", import.meta.url);
    const res = await fetch(fontUrl);
    if (res.ok) return await res.arrayBuffer();
  } catch {
    // fall back to filesystem path
  }
  const fontPath = path.join(process.cwd(), "src/assets/fonts/NotoSansBengali-Bold.ttf");
  const data = await readFile(fontPath);
  const buf = new ArrayBuffer(data.byteLength);
  new Uint8Array(buf).set(data);
  return buf;
}

function safeName(name: string): string {
  const clean = name.replace(/s+/g, " ").trim();
  return clean.length > 40 ? `${clean.slice(0, 40)}…` : clean;
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loaded = await loadWish(id);
  const creatorName = loaded.status === "found" ? safeName(loaded.record.creatorName) : "একজন বন্ধু";
  const fontData = await loadBanglaFont();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(180deg, #1B1147 0%, #2A1C66 100%)",
          color: "#FFF8FF",
          fontFamily: "Noto Sans Bengali",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background:
              "radial-gradient(circle at 20% 20%, rgba(255,182,39,0.22) 0%, rgba(255,182,39,0) 28%), radial-gradient(circle at 80% 30%, rgba(255,61,129,0.20) 0%, rgba(255,61,129,0) 24%), radial-gradient(circle at 50% 85%, rgba(46,230,197,0.16) 0%, rgba(46,230,197,0) 28%)",
            display: "flex",
          }}
        />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "14px 24px",
              borderRadius: 999,
              background: "rgba(255,248,255,0.08)",
              border: "2px solid rgba(255,182,39,0.35)",
              color: "#FFB627",
              fontSize: 30,
            }}
          >
            উইশ বক্স ২০২৭
          </div>
          <div style={{ display: "flex", fontSize: 52 }}>🎁</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              fontSize: 72,
              lineHeight: 1.15,
              color: "#FFB627",
            }}
          >
            {creatorName}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 52,
              lineHeight: 1.3,
              color: "#FFF8FF",
            }}
          >
            তোমার জন্য একটা গিফট পাঠিয়েছে
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 28,
            color: "rgba(255,248,255,0.78)",
          }}
        >
          <div style={{ display: "flex" }}>বন্ধুত্বের কুইজ + চ্যালেঞ্জ</div>
          <div style={{ display: "flex", color: "#2EE6C5" }}>শুভ নববর্ষ ২০২৭</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: "Noto Sans Bengali",
          data: fontData,
          weight: 700,
          style: "normal",
        },
      ],
    },
  );
}
