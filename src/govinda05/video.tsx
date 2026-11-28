import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import lines from "./lines.json";

type LineItem = {
  id: string;
  startSec?: number;
  endSec?: number;
  start?: number;
  end?: number;
  text?: string;
};

const SCENE_MAP: Array<{
  scene: string;
  fromLine: number;
  toLine: number;
  motion: "zoomIn" | "zoomOut" | "panLeft" | "panRight";
}> = [
  { scene: "s01.png", fromLine: 1, toLine: 1, motion: "zoomIn" },
  { scene: "s02.png", fromLine: 2, toLine: 3, motion: "panRight" },
  { scene: "s03.png", fromLine: 4, toLine: 5, motion: "zoomIn" },
  { scene: "s04.png", fromLine: 6, toLine: 6, motion: "panLeft" },
  { scene: "s05.png", fromLine: 7, toLine: 8, motion: "zoomIn" },
  { scene: "s06.png", fromLine: 9, toLine: 9, motion: "zoomOut" },
  { scene: "s07.png", fromLine: 10, toLine: 11, motion: "panRight" },
  { scene: "s08.png", fromLine: 12, toLine: 12, motion: "zoomIn" },
  { scene: "s09.png", fromLine: 13, toLine: 13, motion: "panLeft" },
  { scene: "s10.png", fromLine: 14, toLine: 15, motion: "zoomIn" },
  { scene: "s11.png", fromLine: 16, toLine: 16, motion: "zoomOut" },
  { scene: "s12.png", fromLine: 17, toLine: 19, motion: "panRight" },
  { scene: "s13.png", fromLine: 20, toLine: 21, motion: "zoomIn" },
  { scene: "s14.png", fromLine: 22, toLine: 25, motion: "panLeft" },
  { scene: "s15.png", fromLine: 26, toLine: 28, motion: "zoomIn" },
  { scene: "s16.png", fromLine: 29, toLine: 31, motion: "zoomOut" },
  { scene: "s17.png", fromLine: 32, toLine: 34, motion: "panRight" },
  { scene: "s18.png", fromLine: 35, toLine: 37, motion: "zoomIn" },
  { scene: "s19.png", fromLine: 38, toLine: 38, motion: "panLeft" },
  { scene: "s20.png", fromLine: 39, toLine: 40, motion: "zoomIn" },
  { scene: "s21.png", fromLine: 41, toLine: 42, motion: "panRight" },
  { scene: "s22.png", fromLine: 43, toLine: 45, motion: "zoomOut" },
];

function getLineNumber(id: string): number {
  const match = id.match(/\d+/);
  return match ? parseInt(match[0], 10) : 1;
}

export const Govinda05Video: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const typedLines = lines as LineItem[];
  const activeLine =
    typedLines.find((item) => {
      const start = item.startSec ?? item.start ?? 0;
      const end = item.endSec ?? item.end ?? 9999;
      return currentSec >= start && currentSec < end;
    }) ?? typedLines[typedLines.length - 1];

  const lineNum = activeLine ? getLineNumber(activeLine.id) : 1;
  const matchedScene =
    SCENE_MAP.find((s) => lineNum >= s.fromLine && lineNum <= s.toLine) ??
    SCENE_MAP[0];

  const progress = interpolate(frame % (fps * 8), [0, fps * 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  let scale = 1.04;
  let translateX = 0;

  if (matchedScene.motion === "zoomIn") {
    scale = interpolate(progress, [0, 1], [1.02, 1.12]);
  } else if (matchedScene.motion === "zoomOut") {
    scale = interpolate(progress, [0, 1], [1.12, 1.02]);
  } else if (matchedScene.motion === "panLeft") {
    scale = 1.1;
    translateX = interpolate(progress, [0, 1], [25, -25]);
  } else if (matchedScene.motion === "panRight") {
    scale = 1.1;
    translateX = interpolate(progress, [0, 1], [-25, 25]);
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <Img
        src={staticFile(matchedScene.scene)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${scale}) translateX(${translateX}px)`,
        }}
      />
    </AbsoluteFill>
  );
};export const DamodaraVideo = Govinda05Video;
export const TOTAL = 9770;
