"use client";

import { actionErrorMessage } from "@/lib/clientErrors";
import { useState } from "react";
import { useToast } from "@/components/ToastProvider";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { KID_COLORS, KID_COLOR_CLASSES, KID_EMOJIS, type KidColor } from "@/lib/kids";
import { createKid, resetKidPassword, updateKid, type KidCredentials } from "./actions";

export function CredentialsBox({ credentials, onClose }: { credentials: KidCredentials; onClose: () => void }) {
  return (
    <div role="status" className="rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm">
      <p className="font-medium text-foreground">Inloggegevens van {credentials.name}</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-muted">Gebruikersnaam</dt>
        <dd className="font-mono font-medium select-all">{credentials.username}</dd>
        <dt className="text-muted">Wachtwoord</dt>
        <dd className="font-mono font-medium select-all">{credentials.password}</dd>
      </dl>
      <p className="mt-2 text-xs text-muted">
        Noteer dit nu: het wachtwoord wordt niet opnieuw getoond. Je kunt later altijd een nieuw wachtwoord maken. Inloggen kan op
        dezelfde inlogpagina als jij.
      </p>
      <Button type="button" variant="secondary" className="mt-3" onClick={onClose}>
        Klaar
      </Button>
    </div>
  );
}

function LookFields({
  defaults,
}: {
  defaults?: { name: string; emoji: string; color: string; allowance_amount: number | null; allowance_period: string };
}) {
  const [color, setColor] = useState<KidColor>((defaults?.color as KidColor) ?? "oranje");
  const [emoji, setEmoji] = useState(defaults?.emoji ?? KID_EMOJIS[0]);

  return (
    <>
      <Input label="Naam" name="name" required maxLength={30} defaultValue={defaults?.name} placeholder="Bijv. Emma" />

      <fieldset>
        <legend className="mb-1 text-xs text-muted">Plaatje</legend>
        <div className="flex flex-wrap gap-2">
          {KID_EMOJIS.map((e) => (
            <label
              key={e}
              className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border text-xl ${
                emoji === e ? "border-accent bg-accent/10" : "border-border"
              }`}
            >
              <input type="radio" name="emoji" value={e} checked={emoji === e} onChange={() => setEmoji(e)} className="sr-only" />
              <span aria-label={e}>{e}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1 text-xs text-muted">Kleur</legend>
        <div className="flex flex-wrap gap-2">
          {KID_COLORS.map((c) => (
            <label
              key={c}
              className={`h-8 w-8 cursor-pointer rounded-full ${KID_COLOR_CLASSES[c].bg} ${
                color === c ? "ring-2 ring-foreground ring-offset-2 ring-offset-surface" : ""
              }`}
              title={c}
            >
              <input type="radio" name="color" value={c} checked={color === c} onChange={() => setColor(c)} className="sr-only" />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Zakgeld (€, leeg = geen)"
          name="allowance_amount"
          inputMode="decimal"
          defaultValue={defaults?.allowance_amount ?? ""}
          placeholder="Bijv. 5"
        />
        <Select label="Per" name="allowance_period" defaultValue={defaults?.allowance_period ?? "week"}>
          <option value="week">week</option>
          <option value="maand">maand</option>
        </Select>
      </div>
    </>
  );
}

export function KidCreateForm() {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<KidCredentials | null>(null);
  const [formKey, setFormKey] = useState(0);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const result = await createKid(new FormData(e.currentTarget));
      setCredentials(result);
      setFormKey((k) => k + 1);
      showToast("Account aangemaakt.");
    } catch (err) {
      setError(actionErrorMessage(err, "Aanmaken mislukt."));
    } finally {
      setSaving(false);
    }
  }

  if (credentials) return <CredentialsBox credentials={credentials} onClose={() => setCredentials(null)} />;

  return (
    <form key={formKey} onSubmit={handleSubmit} className="flex flex-col gap-4">
      <LookFields />
      <Input
        label="Gebruikersnaam om mee in te loggen"
        name="username"
        required
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        placeholder="Bijv. emma2015"
        hint="3 tot 20 tekens, kleine letters en cijfers. Het wachtwoord maakt Stekkie voor je."
      />
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <Button type="submit" disabled={saving} className="w-fit">
        {saving ? "Bezig…" : "Account aanmaken"}
      </Button>
    </form>
  );
}

export function KidEditForm({
  kidId,
  defaults,
}: {
  kidId: string;
  defaults: { name: string; emoji: string; color: string; allowance_amount: number | null; allowance_period: string };
}) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await updateKid(kidId, new FormData(e.currentTarget));
      showToast("Opgeslagen.");
    } catch (err) {
      setError(actionErrorMessage(err, "Opslaan mislukt."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <LookFields defaults={defaults} />
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <Button type="submit" disabled={saving} className="w-fit">
        {saving ? "Bezig…" : "Opslaan"}
      </Button>
    </form>
  );
}

export function ResetPasswordButton({ kidId }: { kidId: string }) {
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);
  const [credentials, setCredentials] = useState<KidCredentials | null>(null);

  async function handleClick() {
    if (!window.confirm("Een nieuw wachtwoord maken? Het oude wachtwoord werkt dan niet meer.")) return;
    setPending(true);
    try {
      setCredentials(await resetKidPassword(kidId));
    } catch (err) {
      showToast(actionErrorMessage(err, "Mislukt."), "error");
    } finally {
      setPending(false);
    }
  }

  if (credentials) return <CredentialsBox credentials={credentials} onClose={() => setCredentials(null)} />;
  return (
    <Button type="button" variant="secondary" onClick={handleClick} disabled={pending} className="w-fit">
      {pending ? "Bezig…" : "Nieuw wachtwoord maken"}
    </Button>
  );
}
