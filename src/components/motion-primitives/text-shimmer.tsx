import { cn } from "@/lib/utils";

/** A light sweep across a short label. CSS only, so it costs no script frames. */
export function TextShimmer({
  children,
  className,
  spread = 2,
}: {
  children: string;
  className?: string;
  spread?: number;
}) {
  return (
    <span
      className={cn(
        "text-shimmer relative inline-block bg-[length:250%_100%,auto] bg-clip-text",
        "text-transparent [--base-color:#a1a1aa] [--base-gradient-color:#000]",
        "[background-repeat:no-repeat,padding-box] [--bg:linear-gradient(90deg,#0000_calc(50%-var(--spread)),var(--base-gradient-color),#0000_calc(50%+var(--spread)))]",
        "dark:[--base-color:#71717a] dark:[--base-gradient-color:#ffffff] dark:[--bg:linear-gradient(90deg,#0000_calc(50%-var(--spread)),var(--base-gradient-color),#0000_calc(50%+var(--spread)))]",
        className,
      )}
      style={
        {
          "--spread": `${children.length * spread}px`,
          backgroundImage: "var(--bg), linear-gradient(var(--base-color), var(--base-color))",
        } as React.CSSProperties
      }
    >
      {children}
    </span>
  );
}
