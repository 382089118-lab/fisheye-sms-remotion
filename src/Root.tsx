import React from 'react';
import {Composition} from 'remotion';
import {FisheyeSMS, W, H, FPS, DURATION} from './FisheyeSMS';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="FisheyeSMS"
        component={FisheyeSMS}
        props={{fisheye: 'concave'}}
        durationInFrames={DURATION}
        fps={FPS}
        width={W}
        height={H}
      />
      <Composition
        id="FisheyeSMSConvex"
        component={FisheyeSMS}
        props={{fisheye: 'convex'}}
        durationInFrames={DURATION}
        fps={FPS}
        width={W}
        height={H}
      />
    </>
  );
};
