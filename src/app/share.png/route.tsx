import { readFile } from "node:fs/promises";
import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export async function GET() {
  const font = await readFile("assets/fonts/GenRyuMin2TC-SB.otf");
  const landscape = await readFile("public/landscape.svg", "base64");
  return new ImageResponse(
    <div style={{
      width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: "135px 88px",
      backgroundColor: "#11191c", color: "#f6e9cc", fontFamily: "GenRyu",
      backgroundImage: "url(data:image/svg+xml;base64," + landscape + ")",
      backgroundSize: "1200px 384px", backgroundRepeat: "no-repeat", fontSize: 98,
    }}>
      华夏剧典
      <div style={{ display: "flex", color: "#dfbf83", fontSize: 38, marginTop: 80 }}>
        沿朝代时间轴看剧
      </div>
    </div>,
    { fonts: [{ name: "GenRyu", data: font }] },
  );
}
