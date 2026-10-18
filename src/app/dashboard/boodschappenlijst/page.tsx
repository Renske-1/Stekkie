import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import AddShoppingItemForm from "../boodschappen/AddShoppingItemForm";
import ShoppingList from "../boodschappen/ShoppingList";

export const metadata = { title: "Boodschappenlijst" };

export default async function BoodschappenlijstPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("shopping_items").select("*").eq("list", "boodschappen").order("created_at", { ascending: true });

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.boodschappenlijst}
        color="teal"
        title="Boodschappenlijst"
        subtitle="De gezamenlijke lijst voor de supermarkt. Jullie zien allebei meteen wat erbij komt en wat al in het mandje ligt."
      />

      <AddShoppingItemForm list="boodschappen" />

      <ShoppingList items={data ?? []} list="boodschappen" />
    </div>
  );
}
