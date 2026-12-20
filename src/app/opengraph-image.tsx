import { ImageResponse } from "next/og";
import { APP, getAppDomain } from "@/config/app";
import defaultMessages from "../../messages/ca.json";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          backgroundColor: "#faf8f5",
          color: "#1c1917",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "12px",
              backgroundColor: "#b54524",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "26px",
              fontWeight: 700,
            }}
          >
            TM
          </div>
          <span style={{ fontSize: "26px", fontWeight: 700, color: "#5c544b" }}>
            {getAppDomain()}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: "64px", fontWeight: 800, lineHeight: 1.08 }}>
            {APP.name}
          </div>
          <div style={{ fontSize: "30px", color: "#5c544b", maxWidth: "920px" }}>
            {defaultMessages.meta.description}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #d5cdc1",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#5c544b",
          }}
        >
          <span>{defaultMessages.common.independentNotice}</span>
        </div>
      </div>
    ),
    size,
  );
}
