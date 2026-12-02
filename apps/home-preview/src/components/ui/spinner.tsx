import { Loading } from "@montage-ui/core";
import "./spinner.css";

export function Spinner({ size = 16 }: { size?: number }) {
  const inlineElement = { as: "span" };
  return (
    <Loading
      {...inlineElement}
      className="ds-spinner"
      variant="circular"
      size={`${size}px`}
      aria-hidden="true"
    />
  );
}
