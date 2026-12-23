import { Children, cloneElement, isValidElement } from "react";

type SplitHeadingProps = {
  children: React.ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3";
  label?: string;
};

/**
 * Wraps every word in a mask so it can rise in with CSS alone. Rendered on the
 * server: the heading starts moving at first paint and needs no hydration.
 */
function splitWords(node: React.ReactNode, count: { i: number }): React.ReactNode {
  return Children.map(node, (child) => {
    if (typeof child === "string") {
      return child.split(/(\s+)/).map((part, index) => {
        if (!part.trim()) return part;
        const style = { "--i": count.i++ } as React.CSSProperties;
        return (
          <span key={index} className="word-mask">
            <span className="word-rise" style={style}>
              {part}
            </span>
          </span>
        );
      });
    }
    if (isValidElement<{ children?: React.ReactNode }>(child) && child.props.children) {
      return cloneElement(child, undefined, splitWords(child.props.children, count));
    }
    return child;
  });
}

export function SplitHeading({
  children,
  className,
  as: Tag = "h1",
  label,
}: SplitHeadingProps) {
  return (
    <Tag className={className} aria-label={label}>
      {splitWords(children, { i: 0 })}
    </Tag>
  );
}
