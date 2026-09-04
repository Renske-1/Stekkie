export default function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-xl bg-surface p-5 shadow-sm ${className}`}>{children}</div>
  );
}
