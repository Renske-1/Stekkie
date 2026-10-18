import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import AddShoppingItemForm from "./AddShoppingItemForm";
import ShoppingList from "./ShoppingList";

export const metadata = { title: "Bouwmarktlijst" };

export default async function BoodschappenPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("shopping_items").select("*").eq("list", "bouwmarkt").order("created_at", { ascending: true });

  const items = data ?? [];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.boodschappen}
        color="teal"
        title="Bouwmarktlijst"
        subtitle="Wat je nog moet kopen voor de bouwmarkt of een klus — vink af zodra je het hebt."
      />

      <AddShoppingItemForm />

      <ShoppingList items={items} />
    </div>
  );
}
