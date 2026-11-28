import React from "react";
import { Composition } from "remotion";
import { DamodaraVideo, TOTAL } from "./govinda05/video";
export const Root: React.FC = () => (
  <Composition id="Damodara" component={DamodaraVideo} durationInFrames={TOTAL} fps={30} width={1920} height={1080} />
);
