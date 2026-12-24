import Image from "next/image";

/**
 * Het Stekkie-logo. Op een donkere achtergrond staat de lichte variant met doorzichtige achtergrond (de gewone heeft
 * een crèmekleurig vlak, dat met mix-blend-multiply wegvalt, en donkere letters); "auto" kiest zelf op basis van het gekozen thema.
 */
export default function Logo({
  className = "h-9 w-auto",
  tone = "auto",
  priority = false,
}: {
  className?: string;
  tone?: "auto" | "onDark";
  priority?: boolean;
}) {
  const light = <Image src="/logo-light.png" alt="Stekkie" width={140} height={45} priority={priority} className={className} />;
  if (tone === "onDark") return light;

  return (
    <>
      <Image src="/logo.png" alt="Stekkie" width={140} height={45} priority={priority} className={`${className} mix-blend-multiply dark:hidden`} />
      <Image src="/logo-light.png" alt="" aria-hidden="true" width={140} height={45} priority={priority} className={`${className} hidden dark:block`} />
    </>
  );
}
