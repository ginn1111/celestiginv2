import Image from "next/image";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useT } from "@/lib/i18n/language";
import preview from "./preview.json";

const seasons = Object.values(preview.palettes);
export function PaletteBrowser({
  index,
  change,
}: {
  index: number;
  change: (value: number) => void;
}) {
  const t = useT();
  const [active, select] = useState<string>();
  const season = seasons.at(index)!;
  const colors = season.colors;
  const selected = colors.find((c) => c.hex === active);
  function browse(next: number) {
    select(undefined);
    change((next + seasons.length) % seasons.length);
  }
  return (
    <section className="browser" aria-label={t("detect.browse")}>
      <div className="portrait">
        <Image
          src="/art/atelier-portrait.webp"
          alt=""
          width={720}
          height={964}
          priority
          unoptimized
        />
        <div className="swatches">
          {colors.map((c) => (
            <button
              key={c.hex}
              style={{ backgroundColor: c.hex }}
              aria-label={c.name + " " + c.hex}
              aria-pressed={active === c.hex}
              onClick={() => select(active === c.hex ? undefined : c.hex)}
            />
          ))}
        </div>
        {selected && (
          <div className="readout" role="status">
            {selected.name} <small>{selected.hex}</small>
          </div>
        )}
      </div>{" "}
      <div className="paging">
        <button aria-label={t("detect.prev")} onClick={() => browse(index - 1)}>
          <Icon name="arrow" />
        </button>
        <div className="seasonPicker">
          <h2 aria-live="polite">
            {season.name}{" "}
            <small>{String(index + 1).padStart(2, "0")} / 12</small>
          </h2>
          <select
            aria-label={t("detect.browse")}
            value={index}
            onChange={(event) => browse(event.currentTarget.selectedIndex)}
          >
            {seasons.map((item, i) => (
              <option key={item.name} value={i}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
        <button aria-label={t("detect.next")} onClick={() => browse(index + 1)}>
          <Icon name="arrow" />
        </button>
      </div>
    </section>
  );
}
