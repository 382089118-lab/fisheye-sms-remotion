import React from 'react';
import {Composition} from 'remotion';
import {FisheyeSMS, W, H, FPS, DURATION} from './FisheyeSMS';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="FisheyeSMS"
        component={FisheyeSMS}
        props={{fisheye: 'bulge'}}
        durationInFrames={DURATION}
        fps={FPS}
        width={W}
        height={H}
      />
      <Composition
        id="FisheyeSMSDent"
        component={FisheyeSMS}
        props={{fisheye: 'dent'}}
        durationInFrames={DURATION}
        fps={FPS}
        width={W}
        height={H}
      />
    </>
  );
};
