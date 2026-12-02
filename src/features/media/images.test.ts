import { describe, expect, it } from "vitest";
import { sniffImage } from "./images";

const bytes = (...head: number[]) => Uint8Array.from([...head, ...new Array(20).fill(0)]);
describe("sniffImage", () => {
  it("recognises the four allowed formats by their bytes", () => {
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(sniffImage(bytes(0x47, 0x49, 0x46, 0x38, 0x39, 0x61))).toBe("image/gif");
    expect(sniffImage(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0]))).toBe("image/webp");
  });
  it("refuses SVG, HTML, scripts, PDFs and empty or short files", () => {
    for (const text of ["<svg xmlns='http://www.w3.org/2000/svg'></svg>", "<html><script>alert(1)</script></html>", "%PDF-1.7 something long", "GIF"]) {
      expect(sniffImage(new TextEncoder().encode(text.padEnd(30)))).toBeNull();
    }
    expect(sniffImage(new Uint8Array())).toBeNull();
  });
  it("refuses a RIFF file that is not WebP", () => {
    expect(sniffImage(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45, 0]))).toBeNull();
  });
});
