"use client";

import { useEffect, useRef, useState } from "react";
import { uploadFile } from "@/lib/supabase/upload";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import AddCard from "@/components/ui/AddCard";
import { useToast } from "@/components/ToastProvider";
import ReceiptPicker from "@/components/ui/ReceiptPicker";
import { addUnexpectedCost, updateUnexpectedCost } from "./actions";
import { matchCategory, type PostOption } from "@/lib/expenseCategories";
import { todayISO } from "@/lib/format";
import { DEDUCTIBLE_KINDS } from "@/lib/deductible";
import { actionErrorMessage } from "@/lib/clientErrors";
import { parseReceipt } from "@/lib/receiptParse";
import { readReceiptText } from "@/lib/receiptOcr";

async function formDataWithReceipt(form: HTMLFormElement, receipt: File | null) {
  const formData = new FormData(form);
  if (receipt) {
    formData.set("receipt_path", await uploadFile("documenten", "bonnetjes", receipt));
  }
  return formData;
}

type ScanState =
  | { status: "idle" }
  | { status: "busy"; progress: number }
  | { status: "done"; message: string; warn: boolean }
  | { status: "failed"; message: string };

export function AddUnexpectedCostForm({
  categories,
  posts,
  kind = "boekje",
  keepOpen = false,
  defaultOpen = false,
  checkShared = false,
}: {
  categories: string[];
  posts: Record<string, PostOption[]>;
  /** "boekje" = een gewone aankoop uit het huishoudboekje; "overig" = een eenmalige uitgave buiten het budget. */
  kind?: "overig" | "boekje";
  /** Na het opslaan open blijven (en datum en hoofdpost onthouden), zodat je meteen de volgende aankoop kunt invoeren. */
  keepOpen?: boolean;
  defaultOpen?: boolean;
  /** Is er een foto naar Stekkie gedeeld? Haal die op en lees hem meteen. */
  checkShared?: boolean;
}) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(defaultOpen);
  const [incoming, setIncoming] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [pickerKey, setPickerKey] = useState(0);
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState(categories[0]);
  const [itemId, setItemId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [scan, setScan] = useState<ScanState>({ status: "idle" });
  // Velden die je zelf hebt aangepast, overschrijft de scan nooit.
  const touched = useRef(new Set<string>());
  const scanRun = useRef(0);

  function touch(field: string) {
    touched.current.add(field);
  }

  useEffect(() => {
    if (!checkShared || !("caches" in window)) return;
    (async () => {
      try {
        const cache = await caches.open("stekkie-delen");
        const response = await cache.match("/delen-bestand");
        if (!response) return;
        const blob = await response.blob();
        const name = decodeURIComponent(response.headers.get("X-Filename") ?? "bon");
        await cache.delete("/delen-bestand");
        if (blob.size > 0) {
          setOpen(true);
          setIncoming(new File([blob], name, { type: blob.type }));
        }
      } catch {
        // Genegeerd: zonder de gedeelde foto is het formulier gewoon leeg.
      }
    })();
  }, [checkShared]);

  async function handleReceipt(file: File | null) {
    setReceipt(file);
    const run = ++scanRun.current;
    if (!file) {
      setScan({ status: "idle" });
      return;
    }
    if (!file.type.startsWith("image/")) {
      setScan({ status: "failed", message: "Een pdf wordt niet automatisch gelezen. Vul de gegevens zelf in." });
      return;
    }

    setScan({ status: "busy", progress: 0 });
    try {
      const text = await readReceiptText(file, (progress) => {
        if (run === scanRun.current) setScan({ status: "busy", progress });
      });
      if (run !== scanRun.current) return;

      const parsed = parseReceipt(text, todayISO());
      const filled: string[] = [];
      if (parsed.amount !== null && !touched.current.has("amount")) {
        setAmount(String(parsed.amount));
        filled.push("bedrag");
      }
      if (parsed.date && !touched.current.has("date")) {
        setDate(parsed.date);
        filled.push("datum");
      }
      const matched = parsed.category ? matchCategory(parsed.category, categories) : null;
      if (matched && !touched.current.has("category")) {
        setCategory(matched);
        setItemId("");
        filled.push("categorie");
      }
      if (parsed.merchant && !touched.current.has("description")) {
        setDescription(parsed.merchant);
        filled.push("omschrijving");
      }

      if (filled.length === 0) {
        setScan({ status: "failed", message: "Ik kon op deze foto niets lezen. Probeer een scherpere foto bij goed licht, of vul het zelf in." });
      } else {
        setScan({
          status: "done",
          message: `Ingevuld vanuit je bonnetje: ${filled.join(", ")}. Controleer even of het klopt${parsed.amount !== null && !parsed.amountConfident ? " (het bedrag is een inschatting)" : ""}.`,
          warn: parsed.amount !== null && !parsed.amountConfident,
        });
      }
    } catch {
      if (run === scanRun.current) {
        setScan({ status: "failed", message: "Het bonnetje lezen lukte niet. Je kunt de gegevens zelf invullen; de foto wordt wel bewaard." });
      }
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const form = e.currentTarget;
    try {
      await addUnexpectedCost(await formDataWithReceipt(form, receipt));
      form.reset();
      setReceipt(null);
      setPickerKey((k) => k + 1);
      setItemId("");
      setAmount("");
      setDescription("");
      touched.current.clear();
      scanRun.current++;
      setScan({ status: "idle" });
      if (!keepOpen) {
        setDate(todayISO());
        setCategory(categories[0]);
        setOpen(false);
      }
      showToast("Uitgave opgeslagen.");
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AddCard open={open} onOpenChange={setOpen} label="Nieuwe uitgave" title="Nieuwe uitgave">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <input type="hidden" name="kind" value={kind} />
        <div className="flex flex-col gap-2 sm:col-span-3">
          <ReceiptPicker
            key={pickerKey}
            incoming={incoming}
            label="Scan een bonnetje: bedrag, datum en winkel worden automatisch ingevuld"
            onChange={handleReceipt}
          />
          {scan.status === "busy" && (
            <p role="status" className="text-xs text-muted">
              Bonnetje wordt gelezen… {scan.progress > 0 ? `${Math.round(scan.progress * 100)}%` : "even geduld, de eerste keer duurt wat langer"}
            </p>
          )}
          {scan.status === "done" && (
            <p role="status" className={`text-xs ${scan.warn ? "text-yellow-700" : "text-[var(--huis-groen)]"}`}>
              {scan.message}
            </p>
          )}
          {scan.status === "failed" && (
            <p role="status" className="text-xs text-muted">
              {scan.message}
            </p>
          )}
        </div>
        <Input
          label="Datum"
          type="date"
          name="date"
          value={date}
          onChange={(e) => {
            touch("date");
            setDate(e.target.value);
          }}
          required
        />
        <Select
          label="Categorie"
          name="category"
          value={category}
          onChange={(e) => {
            touch("category");
            setCategory(e.target.value);
            setItemId("");
          }}
          required
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        {(posts[category] ?? []).length > 0 && (
          <Select label="Post (optioneel)" name="item_id" value={itemId} onChange={(e) => setItemId(e.target.value)}>
            <option value="">Geen specifieke post</option>
            {(posts[category] ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        )}
        <Input
          label="Bedrag (€)"
          type="number"
          name="amount"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => {
            touch("amount");
            setAmount(e.target.value);
          }}
          required
        />
        <div className="sm:col-span-3">
          <Input
            label="Omschrijving"
            name="description"
            placeholder="Bijv. nieuwe accu bij de garage"
            value={description}
            onChange={(e) => {
              touch("description");
              setDescription(e.target.value);
            }}
          />
        </div>
        <div className="sm:col-span-3 sm:w-1/2">
          <DeductibleSelect />
        </div>
        {error && <p className="text-xs text-danger sm:col-span-3">{error}</p>}
        <Button type="submit" disabled={saving || scan.status === "busy"} className="sm:col-span-3 sm:w-fit">
          {saving ? "Bezig…" : "Toevoegen"}
        </Button>
      </form>
    </AddCard>
  );
}

export type UnexpectedCost = {
  id: string;
  date: string;
  category: string;
  description: string | null;
  amount: number;
  receipt_path: string | null;
  item_id?: string | null;
  kind?: "overig" | "boekje";
  deductible?: string | null;
};

/** Is dit een uitgave die je kunt opvoeren bij je belastingaangifte (zorgkosten, giften, studiekosten)? */
function DeductibleSelect({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <Select label="Aftrekbaar voor je aangifte? (optioneel)" name="deductible" defaultValue={defaultValue}>
      <option value="">Nee</option>
      {Object.entries(DEDUCTIBLE_KINDS).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </Select>
  );
}

export function EditUnexpectedCostForm({ row, categories, posts, onSaved }: { row: UnexpectedCost; categories: string[]; posts: Record<string, PostOption[]>; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [category, setCategory] = useState(row.category);
  const [itemId, setItemId] = useState(row.item_id ?? "");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await updateUnexpectedCost(row.id, await formDataWithReceipt(e.currentTarget, receipt));
      onSaved();
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input label="Omschrijving" name="description" defaultValue={row.description ?? ""} />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Datum" type="date" name="date" defaultValue={row.date} required />
        <Input label="Bedrag (€)" type="number" name="amount" step="0.01" min="0" defaultValue={row.amount} required />
      </div>
      <Select
        label="Categorie"
        name="category"
        value={category}
        onChange={(e) => {
          setCategory(e.target.value);
          setItemId("");
        }}
        required
      >
        {categories.includes(row.category) ? null : <option value={row.category}>{row.category}</option>}
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </Select>
      {(posts[category] ?? []).length > 0 && (
        <Select label="Post (optioneel)" name="item_id" value={itemId} onChange={(e) => setItemId(e.target.value)}>
          <option value="">Geen specifieke post</option>
          {(posts[category] ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      )}
      <ReceiptPicker
        label={row.receipt_path ? "Nieuw bewijs (vervangt het huidige)" : "Bewijs (bonnetje / factuur)"}
        onChange={setReceipt}
      />
      <DeductibleSelect defaultValue={row.deductible ?? ""} />
      {error && <p className="text-xs text-danger">{error}</p>}
      <Button type="submit" disabled={saving} className="w-fit">
        {saving ? "Bezig…" : "Opslaan"}
      </Button>
    </form>
  );
}
