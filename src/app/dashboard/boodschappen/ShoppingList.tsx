"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import EditDialog from "@/components/ui/EditDialog";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import CollapsibleSection from "@/components/ui/CollapsibleSection";
import { useToast } from "@/components/ToastProvider";
import { deleteShoppingItem, toggleShoppingItemDone, updateShoppingItem } from "./actions";

type ShoppingItem = {
  id: string;
  name: string;
  note: string | null;
  done: boolean;
};

function ShoppingRow({ item, onEdit }: { item: ShoppingItem; onEdit: () => void }) {
  const { showToast } = useToast();
  const [toggling, setToggling] = useState(false);

  async function handleToggle() {
    setToggling(true);
    try {
      await toggleShoppingItemDone(item.id, !item.done);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Bijwerken mislukt.", "error");
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="flex items-start gap-3 py-2.5">
      <input
        type="checkbox"
        checked={item.done}
        disabled={toggling}
        onChange={handleToggle}
        className="mt-0.5 h-4 w-4 shrink-0"
        aria-label={item.done ? "Markeer als nog te kopen" : "Markeer als gekocht"}
      />
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">
        <span
          className={`${item.done ? "text-muted line-through" : "text-foreground"} hover:text-[var(--huis-accent)] hover:underline`}
        >
          {item.name}
        </span>
        {item.note && <p className="text-xs text-muted">{item.note}</p>}
      </button>
      <ConfirmDeleteButton action={deleteShoppingItem.bind(null, item.id)} />
    </div>
  );
}

export default function ShoppingList({ items, list = "bouwmarkt" }: { items: ShoppingItem[]; list?: "bouwmarkt" | "boodschappen" }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editingItem = items.find((i) => i.id === editingId) ?? null;
  const todo = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);

  async function handleEditSubmit(id: string, e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      await updateShoppingItem(id, formData);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt.");
    } finally {
      setSaving(false);
    }
  }

  if (items.length === 0) {
    return <p className="rounded-xl bg-surface p-4 text-sm text-muted shadow-sm">Nog geen boodschappen op het lijstje.</p>;
  }

  return (
    <>
      <div className="rounded-xl bg-surface p-5 shadow-sm">
        {todo.length === 0 ? (
          <p className="text-sm text-muted">Niks meer te kopen. 🎉</p>
        ) : (
          <div className="flex flex-col divide-y divide-border">
            {todo.map((item) => (
              <ShoppingRow key={item.id} item={item} onEdit={() => { setError(null); setEditingId(item.id); }} />
            ))}
          </div>
        )}
      </div>

      {done.length > 0 && (
        <CollapsibleSection id={`${list}-gekocht`} title={`Al gekocht (${done.length})`} defaultCollapsed>
          <div className="rounded-xl bg-surface p-5 shadow-sm">
            <div className="flex flex-col divide-y divide-border">
              {done.map((item) => (
                <ShoppingRow key={item.id} item={item} onEdit={() => { setError(null); setEditingId(item.id); }} />
              ))}
            </div>
          </div>
        </CollapsibleSection>
      )}

      <EditDialog open={editingItem !== null} onClose={() => setEditingId(null)} title="Boodschap bewerken">
        {editingItem && (
          <form onSubmit={(e) => handleEditSubmit(editingItem.id, e)} className="flex flex-col gap-4">
            <Input label="Wat moet je hebben?" name="name" defaultValue={editingItem.name} required />
            <Input label="Notitie" name="note" defaultValue={editingItem.note ?? ""} />
            {error && <p className="text-xs text-danger">{error}</p>}
            <Button type="submit" disabled={saving} className="w-fit">
              {saving ? "Bezig…" : "Opslaan"}
            </Button>
          </form>
        )}
      </EditDialog>
    </>
  );
}
