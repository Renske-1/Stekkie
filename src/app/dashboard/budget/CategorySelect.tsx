import Select from "@/components/ui/Select";
import { ITEM_CATEGORIES, SECTION_GROUP_LABEL } from "@/lib/budget";

/** De categorie van een post in een formulier. Leeg is: dezelfde als de hoofdpost. */
export default function CategorySelect({ defaultValue }: { defaultValue?: string | null }) {
  return (
    <Select label="Categorie" name="category" defaultValue={defaultValue ?? ""}>
      <option value="">Zelfde als hoofdpost</option>
      {ITEM_CATEGORIES.map((c) => (
        <option key={c} value={c}>
          {SECTION_GROUP_LABEL[c]}
        </option>
      ))}
    </Select>
  );
}
