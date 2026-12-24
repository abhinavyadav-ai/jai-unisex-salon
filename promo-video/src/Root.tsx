import React from "react";
import { Composition } from "remotion";
import { JaiSalonReel } from "./JaiSalonReel";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="JaiSalonReel"
      component={JaiSalonReel}
      durationInFrames={1350}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
