/**
 * A row of tall color bars, like fabric laid against the face. Decorative: the palette it shows
 * is also listed by name wherever it is data, so the strip is hidden from assistive tech.
 */
export function DrapeStrip({
  colors,
  className = "",
}: {
  colors: readonly string[];
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={`flex ${className}`.trim()}>
      {colors.map((color) => (
        <span
          key={color}
          className="flex-1"
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  );
}
