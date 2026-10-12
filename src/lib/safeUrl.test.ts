import { describe, expect, it } from "vitest";
import { safeHttpUrl } from "./safeUrl";

describe("safeHttpUrl", () => {
  it("laat gewone http(s)-links door", () => {
    expect(safeHttpUrl("https://www.tiktok.com/@iemand/video/123")).toBe("https://www.tiktok.com/@iemand/video/123");
    expect(safeHttpUrl("http://example.nl/pagina")).toBe("http://example.nl/pagina");
  });

  it("zet https:// voor een link zonder schema", () => {
    expect(safeHttpUrl("www.instagram.com/p/abc")).toBe("https://www.instagram.com/p/abc");
  });

  it("weigert gevaarlijke schema's", () => {
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("JaVaScRiPt:alert(document.cookie)")).toBeNull();
    expect(safeHttpUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(safeHttpUrl("vbscript:msgbox(1)")).toBeNull();
    expect(safeHttpUrl("file:///etc/passwd")).toBeNull();
  });

  it("weigert lege of rare invoer", () => {
    expect(safeHttpUrl("")).toBeNull();
    expect(safeHttpUrl(null)).toBeNull();
    expect(safeHttpUrl("geen link")).toBeNull();
    expect(safeHttpUrl("localhost")).toBeNull();
  });
});
