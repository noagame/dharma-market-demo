
type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={[
        "bg-stone/60 animate-pulse rounded-brand",
        className
      ].join(" ")}
    />
  );
}
