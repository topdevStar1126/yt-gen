import { Composition } from 'remotion';
import { MainComposition } from './compositions/main';

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="MainVideo"
        component={MainComposition}
        durationInFrames={30 * 60} // placeholder: 60s at 30fps
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          compositionData: {},
        }}
      />
    </>
  );
};
