export const metadata = { title: "Noodmap afdrukken" };

// Bewust kaal: geen menu, zodat wat op het scherm staat ook zo op papier komt.
export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return children;
}
