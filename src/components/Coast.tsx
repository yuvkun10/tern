import Svg, { Path, Circle, G } from 'react-native-svg'
export function Coast() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 500 204" preserveAspectRatio="xMidYMax slice">
      <Path fill="#a6d8fa" d="M0 0H500V204H0z" />
      <Circle cx="342" cy="102" r="63" fill="#ffedab" />
      <Path fill="#689ad7" d="M0 115Q95 65 181 106T350 126Q438 100 500 55V204H0Z" />
      <Path fill="#3274c3" d="M0 83Q60 89 118 123L215 147H0Z M500 80L387 143H500Z" />
      <Path fill="#2464b6" d="M0 133H500V204H0Z" />
      {[141, 150, 163, 179, 194].map((y, i) => (
        <Path
          key={i}
          stroke="#74bfe7"
          strokeWidth={2 + i * 0.5}
          d={'M' + (328 - i * 8) + ' ' + y + 'h' + (32 + i * 16)}
        />
      ))}
      <G fill="white">
        <Path d="M125 156h72l-12 10h-51zM165 149V72l-37 77zM170 149V93l26 56Z" />
        <Path d="M255 148h28l-6 5h-19zM274 144v-34l-17 34z" />
      </G>
      <Path fill="#112f61" d="M0 141L80 158L111 182L192 204H0ZM500 126L442 162L379 177L341 204H500Z" />
      <Path
        d="M230 50q8 -2 14 8q7 -9 16 -7M279 36q4 0 9 5q5 -5 11 -4"
        stroke="#17345c"
        strokeWidth="3"
        fill="none"
      />
    </Svg>
  )
}
