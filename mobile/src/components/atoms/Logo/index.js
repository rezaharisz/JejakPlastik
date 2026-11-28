import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import mark from '../../../assets/app-icons/logo-mark';

// The app mark (same shapes as the launcher icon).
// Default is for light screens: green bottle, white trail. On green (splash) pass
// bottleColor="#fff" and trailColor = the green, like the launcher icon.
const Logo = ({ size = 64, bottleColor = mark.colors.trail, trailColor = mark.colors.bottle }) => {
  const { cap, collar, sheen, end } = mark;
  // Crop to the bottle so `size` is the bottle's height.
  const top = cap.y;
  const height = 900 - top;
  const left = mark.center.x - height / 2;
  return (
    <Svg width={size} height={size} viewBox={`${left} ${top} ${height} ${height}`}>
      <Rect x={cap.x} y={cap.y} width={cap.width} height={cap.height} rx={cap.rx} fill={bottleColor} />
      <Rect x={collar.x} y={collar.y} width={collar.width} height={collar.height} rx={collar.rx} fill={bottleColor} />
      <Path d={mark.bottle} fill={bottleColor} />
      <Rect x={sheen.x} y={sheen.y} width={sheen.width} height={sheen.height} rx={sheen.rx} fill={trailColor} opacity={sheen.opacity} />
      <Path
        d={mark.trail}
        fill="none"
        stroke={trailColor}
        strokeWidth={mark.trailWidth}
        strokeLinecap="round"
        strokeDasharray={mark.trailDash}
        strokeDashoffset={mark.trailOffset}
      />
      {mark.stops.map(s => (
        <Circle key={`${s.x}-${s.y}`} cx={s.x} cy={s.y} r={s.r} fill={trailColor} />
      ))}
      <Circle cx={end.x} cy={end.y} r={end.r} fill={mark.colors.accent} stroke={trailColor} strokeWidth={end.ring} />
    </Svg>
  );
};

export { Logo };
