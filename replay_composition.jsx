import { jsxDEV } from "react/jsx-dev-runtime";
import React, { useRef, useEffect } from "react";
import { useCurrentFrame } from "remotion";
import { renderer } from "./renderer.js";
const ReplayComposition = ({ replayData }) => {
  const frame = useCurrentFrame();
  const canvasRef = useRef(null);
  const bgCanvasRef = useRef(null);
  const frameIndex = Math.floor(frame);
  const currentFrameData = replayData.frames[Math.min(frameIndex, replayData.frames.length - 1)];
  useEffect(() => {
    if (!currentFrameData) return;
    const canvas = canvasRef.current;
    const bgCanvas = bgCanvasRef.current;
    const ctx = canvas.getContext("2d");
    const bgCtx = bgCanvas.getContext("2d");
    if (canvas.width !== currentFrameData.width) {
      canvas.width = currentFrameData.width;
      canvas.height = currentFrameData.height;
      bgCanvas.width = currentFrameData.width;
      bgCanvas.height = currentFrameData.height;
    }
    ctx.imageSmoothingEnabled = false;
    bgCtx.imageSmoothingEnabled = false;
    renderer.draw(ctx, bgCtx, currentFrameData, currentFrameData.width, currentFrameData.height);
    ctx.save();
    ctx.font = "48px VT323";
    ctx.fillStyle = "rgba(255, 0, 0, 0.5)";
    ctx.fillText("INSTANT REPLAY", 50, 50);
    ctx.font = "24px VT323";
    ctx.fillStyle = "white";
    ctx.fillText(`Frame: ${frameIndex} / ${replayData.frames.length}`, 50, 80);
    ctx.restore();
  }, [frame, currentFrameData]);
  if (!currentFrameData) return null;
  return /* @__PURE__ */ jsxDEV("div", { style: { width: "100%", height: "100%", position: "relative", background: "#87CEEB" }, children: [
    /* @__PURE__ */ jsxDEV(
      "canvas",
      {
        ref: bgCanvasRef,
        style: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", imageRendering: "pixelated" }
      },
      void 0,
      false,
      {
        fileName: "<stdin>",
        lineNumber: 53,
        columnNumber: 13
      }
    ),
    /* @__PURE__ */ jsxDEV(
      "canvas",
      {
        ref: canvasRef,
        style: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", imageRendering: "pixelated" }
      },
      void 0,
      false,
      {
        fileName: "<stdin>",
        lineNumber: 57,
        columnNumber: 13
      }
    )
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 52,
    columnNumber: 9
  });
};
export {
  ReplayComposition
};
