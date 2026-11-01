import { describe, expect, it } from "vitest";
import { ahSearchUrl, shoppingListText } from "./shopping";

describe("ahSearchUrl", () => {
  it("maakt een zoeklink en zet speciale tekens veilig om", () => {
    expect(ahSearchUrl("melk")).toBe("https://www.ah.nl/zoeken?query=melk");
    expect(ahSearchUrl(" halfvolle melk ")).toBe("https://www.ah.nl/zoeken?query=halfvolle%20melk");
    expect(ahSearchUrl("chips & dip?x=1")).toBe("https://www.ah.nl/zoeken?query=chips%20%26%20dip%3Fx%3D1");
  });
});

describe("shoppingListText", () => {
  it("zet de lijst onder elkaar, met de notitie tussen haakjes", () => {
    expect(shoppingListText([{ name: "Melk", note: "2 pakken" }, { name: " Brood " }, { name: "Kaas", note: "  " }])).toBe(
      "Boodschappen:\n- Melk (2 pakken)\n- Brood\n- Kaas",
    );
  });

  it("geeft alleen de titel bij een lege lijst", () => {
    expect(shoppingListText([])).toBe("Boodschappen:");
  });
});
