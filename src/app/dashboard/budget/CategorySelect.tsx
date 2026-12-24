import Select from "@/components/ui/Select";
import { isItemCategory, ITEM_CATEGORIES, SECTION_GROUP_LABEL } from "@/lib/budget";

/** De categorie van een post in een formulier. */
export default function CategorySelect({ defaultValue }: { defaultValue?: string }) {
  return (
    <Select label="Categorie" name="category" defaultValue={isItemCategory(defaultValue) ? defaultValue : "vast"}>
      {ITEM_CATEGORIES.map((c) => (
        <option key={c} value={c}>
          {SECTION_GROUP_LABEL[c]}
        </option>
      ))}
    </Select>
  );
}
