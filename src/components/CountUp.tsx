interface CountUpProps {
  to: number;
  from?: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

// Evidence values remain readable immediately and never animate through incorrect measurements.
export default function CountUp({
  to,
  decimals = 0,
  prefix = "",
  suffix = "",
  className,
}: CountUpProps) {
  return (
    <span className={className}>
      {prefix}
      {decimals > 0 ? to.toFixed(decimals) : Math.round(to).toString()}
      {suffix}
    </span>
  );
}
