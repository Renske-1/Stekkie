"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { addPurchase } from "./actions";

const CATEGORIEEN = ["Algemeen", "Electronica", "Meubilair", "Accessoires", "Tuin"];
const VERDIEPINGEN = ["Begane grond", "Tweede verdieping", "Zolder", "Tuin", "Algemeen"];

type PlanningTask = { id: string; name: string };

export default function AddPurchaseForm({ planningTasks }: { planningTasks: PlanningTask[] }) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setUploading(true);
    try {
      const form = e.currentTarget;
      const formData = new FormData(form);
      const receipt = formData.get("receipt");
      if (receipt instanceof File && receipt.size > 0) {
        const path = await uploadFile("documenten", "aankopen", receipt);
        formData.set("receipt_path", path);
      }
      formData.delete("receipt");
      await addPurchase(formData);
      form.reset();
      setOpen(false);
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setUploading(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe aankoop" title="Nieuwe aankoop">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Input label="Verdieping" list="verdiepingen" name="floor" />
          <datalist id="verdiepingen">
            {VERDIEPINGEN.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
        </div>
        <Input label="Kamer" name="room" />
        <Select label="Categorie" name="category" required>
          {CATEGORIEEN.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <div className="sm:col-span-3">
          <Input label="Wat" name="item" required />
        </div>
        <Input label="Bedrag nu (€)" type="number" name="amount_now" step="0.01" min="0" />
        <Input label="Bedrag later (€)" type="number" name="amount_later" step="0.01" min="0" />
        <Select label="Gekoppelde klus (optioneel)" name="planning_task_id" defaultValue="">
          <option value="">Geen</option>
          {planningTasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
        <div className="flex flex-col gap-1 sm:col-span-3">
          <label className="text-xs text-muted">Bonnetje / factuur (optioneel)</label>
          <input type="file" name="receipt" accept="image/*,.pdf" className="text-sm" />
        </div>
        {error && <p className="text-xs text-danger sm:col-span-3">{error}</p>}
        <Button type="submit" disabled={uploading} className="sm:col-span-3 sm:w-fit">
          {uploading ? "Bezig…" : "Toevoegen"}
        </Button>
      </form>
    </AddCard>
  );
}
