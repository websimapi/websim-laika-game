import { jsxDEV } from "react/jsx-dev-runtime";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Player } from "@websim/remotion/player";
import { ReplayComposition } from "./replay_composition.jsx";
const ReplayApp = () => {
  const [replayData, setReplayData] = useState(null);
  useEffect(() => {
    const handleMount = (e) => {
      console.log("Mounting Replay with data:", e.detail);
      setReplayData(e.detail);
    };
    const handleUnmount = () => {
      setReplayData(null);
    };
    window.addEventListener("mount-replay", handleMount);
    window.addEventListener("unmount-replay", handleUnmount);
    return () => {
      window.removeEventListener("mount-replay", handleMount);
      window.removeEventListener("unmount-replay", handleUnmount);
    };
  }, []);
  if (!replayData || !replayData.frames || replayData.frames.length === 0) {
    return /* @__PURE__ */ jsxDEV("div", { style: { color: "white", fontFamily: "VT323", fontSize: "32px" }, children: "No Replay Data Available" }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 28,
      columnNumber: 16
    });
  }
  return /* @__PURE__ */ jsxDEV("div", { style: { width: "90%", height: "90%", border: "4px solid white", background: "black" }, children: /* @__PURE__ */ jsxDEV(
    Player,
    {
      component: ReplayComposition,
      durationInFrames: replayData.durationInFrames,
      fps: replayData.fps,
      compositionWidth: replayData.frames[0].width,
      compositionHeight: replayData.frames[0].height,
      controls: true,
      inputProps: { replayData },
      style: { width: "100%", height: "100%" },
      autoPlay: true,
      loop: true
    },
    void 0,
    false,
    {
      fileName: "<stdin>",
      lineNumber: 33,
      columnNumber: 13
    }
  ) }, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 32,
    columnNumber: 9
  });
};
const rootEl = document.getElementById("replay-root");
if (rootEl) {
  createRoot(rootEl).render(/* @__PURE__ */ jsxDEV(ReplayApp, {}, void 0, false, {
    fileName: "<stdin>",
    lineNumber: 51,
    columnNumber: 31
  }));
}
