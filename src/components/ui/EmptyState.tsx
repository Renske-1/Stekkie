import { Scene, type SceneName } from "@/components/drawings";

/** Een pagina of lijst waar nog niets in staat: een tekening en wat je kunt doen. */
export default function EmptyState({ scene, title, children }: { scene: SceneName; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-surface px-6 py-8 text-center shadow-sm">
      <Scene name={scene} />
      <p className="text-lg font-extrabold text-foreground">{title}</p>
      {children && <p className="max-w-md text-sm text-muted">{children}</p>}
    </div>
  );
}
