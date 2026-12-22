import type { CSSProperties } from "react";
import Image from "next/image";
import { sizedImage } from "@/lib/image-loader";
import type { Bluray } from "@/types/bluray";

type Printed = Pick<Bluray, "cover_image_url" | "release_year">;

/**
 * Thickness of a case in pixels. A film is a single case; a series is a box
 * that grows with the seasons owned, as it does on a real shelf.
 */
export const spineWidth = (bluray: Pick<Bluray, "type" | "seasons">) =>
  30 + (bluray.type === "series" ? Math.min(Math.max((bluray.seasons?.length ?? 1) - 1, 0), 6) * 5 : 0);

/** The printed spine: a band of blue plastic, a slice of the cover, the title. */
export function Spine({ bluray, title, className = "" }: { bluray: Printed; title: string; className?: string }) {
  return (
    <span className={`spine-print ${className}`}>
      {bluray.cover_image_url && (
        <Image
          src={sizedImage(bluray.cover_image_url, 92)}
          alt=""
          width={92}
          height={138}
          unoptimized
          draggable={false}
        />
      )}
      <span className="spine-title">{title}</span>
      {bluray.release_year ? <span className="spine-foot">{bluray.release_year}</span> : null}
    </span>
  );
}

/** A cover, or the title printed on bare blue plastic when there is no picture. */
export function Cover({
  src,
  title,
  sizes,
  eager,
  alt = "",
}: {
  src?: string;
  title: string;
  sizes: string;
  eager?: boolean;
  alt?: string;
}) {
  if (!src) {
    return (
      <span className="absolute inset-0 flex items-end p-3 bg-brand text-white font-display text-2xl">
        <span className="line-clamp-4">{title}</span>
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      draggable={false}
      className="object-cover"
    />
  );
}

/** Style that sizes a `.case` or a slot of the shelf. */
export const caseStyle = (bluray: Pick<Bluray, "type" | "seasons">) =>
  ({ "--spine-w": `${spineWidth(bluray)}px` }) as CSSProperties;
