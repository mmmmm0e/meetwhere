import type { Station } from '../types/api'
import { lineColours, lineNames } from '../types/display'

export function LineBadges({ station }: { station: Station }) {
  return (
    <span className="line-badges">
      {station.lines.map((line) => (
        <span
          key={line}
          className="line-badge"
          style={{ backgroundColor: lineColours[line] }}
          title={lineNames[line]}
        >
          {line}
        </span>
      ))}
    </span>
  )
}
