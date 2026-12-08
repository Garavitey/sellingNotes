import { describe, expect, it } from "vitest";
import {
  AttachFileRequest,
  CreateProductRequest,
  LoginRequest,
  PriceCents,
  ProductPriceCents,
  RegisterRequest,
  Slug,
  UpdateProductRequest,
  UpdateStoreSettingsRequest,
  User,
  utf8ByteLength,
} from "./index";

describe("PriceCents", () => {
  it("accepts integer amounts", () => {
    expect(PriceCents.parse(49900)).toBe(49900);
    expect(PriceCents.parse(0)).toBe(0);
  });

  it("rejects floats, negatives and strings", () => {
    expect(PriceCents.safeParse(499.5).success).toBe(false);
    expect(PriceCents.safeParse(-1).success).toBe(false);
    expect(PriceCents.safeParse("499").success).toBe(false);
  });
});

describe("ProductPriceCents", () => {
  it("is at least ₹1, so products can't be free", () => {
    expect(ProductPriceCents.safeParse(0).success).toBe(false);
    expect(ProductPriceCents.safeParse(99).success).toBe(false);
    expect(ProductPriceCents.parse(100)).toBe(100);
    expect(CreateProductRequest.safeParse({ title: "N", priceCents: 0 }).success).toBe(false);
    expect(UpdateProductRequest.safeParse({ priceCents: 50 }).success).toBe(false);
  });
});

describe("RegisterRequest", () => {
  const valid = { email: "  Asha@Example.com ", password: "correct horse", name: " Asha " };

  it("normalises email and name", () => {
    expect(RegisterRequest.parse(valid)).toEqual({
      email: "asha@example.com",
      password: "correct horse",
      name: "Asha",
    });
  });

  it("requires a password of at least 8 characters", () => {
    expect(RegisterRequest.safeParse({ ...valid, password: "short" }).success).toBe(false);
    expect(RegisterRequest.safeParse({ ...valid, password: "12345678" }).success).toBe(true);
  });

  it("caps the password at bcrypt's 72-byte limit, counted in bytes", () => {
    expect(RegisterRequest.safeParse({ ...valid, password: "a".repeat(72) }).success).toBe(true);
    expect(RegisterRequest.safeParse({ ...valid, password: "a".repeat(73) }).success).toBe(false);
    // "é" is 2 bytes in UTF-8: 36 of them are 72 bytes, 37 are 74 bytes (but only 37 characters).
    expect(RegisterRequest.safeParse({ ...valid, password: "é".repeat(36) }).success).toBe(true);
    expect(RegisterRequest.safeParse({ ...valid, password: "é".repeat(37) }).success).toBe(false);
    // Emoji are 4 bytes: 19 of them (38 UTF-16 code units) are 76 bytes.
    expect(RegisterRequest.safeParse({ ...valid, password: "🔑".repeat(19) }).success).toBe(false);
  });

  it("counts UTF-8 bytes", () => {
    expect(utf8ByteLength("abc")).toBe(3);
    expect(utf8ByteLength("é")).toBe(2);
    expect(utf8ByteLength("🔑")).toBe(4);
  });

  it("rejects a bad email and an empty name", () => {
    expect(RegisterRequest.safeParse({ ...valid, email: "nope" }).success).toBe(false);
    expect(RegisterRequest.safeParse({ ...valid, name: "   " }).success).toBe(false);
  });
});

describe("LoginRequest", () => {
  it("does not enforce the register length rules", () => {
    expect(LoginRequest.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(LoginRequest.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});

describe("User", () => {
  it("does not leak extra fields such as the password hash", () => {
    const user = User.parse({
      id: "u1",
      email: "a@b.co",
      name: "A",
      role: "BUYER",
      createdAt: "2026-01-01T00:00:00.000Z",
      passwordHash: "secret",
    });
    expect(user).not.toHaveProperty("passwordHash");
  });
});

describe("CreateProductRequest", () => {
  it("fills defaults", () => {
    expect(CreateProductRequest.parse({ title: "Notes", priceCents: 19900 })).toEqual({
      title: "Notes",
      description: "",
      priceCents: 19900,
      currency: "INR",
      type: "PDF",
    });
  });

  it("rejects a float price and an unknown currency", () => {
    expect(CreateProductRequest.safeParse({ title: "N", priceCents: 199.99 }).success).toBe(false);
    expect(
      CreateProductRequest.safeParse({ title: "N", priceCents: 100, currency: "XYZ" }).success,
    ).toBe(false);
  });

  it("only accepts http(s) cover URLs", () => {
    const base = { title: "N", priceCents: 100 };
    expect(
      CreateProductRequest.safeParse({ ...base, coverImageUrl: "https://x.test/a.jpg" }).success,
    ).toBe(true);
    expect(
      CreateProductRequest.safeParse({ ...base, coverImageUrl: "javascript:alert(1)" }).success,
    ).toBe(false);
  });
});

describe("UpdateProductRequest", () => {
  it("accepts a status change on its own", () => {
    expect(UpdateProductRequest.parse({ status: "PUBLISHED" })).toEqual({ status: "PUBLISHED" });
  });

  it("rejects an empty body", () => {
    expect(UpdateProductRequest.safeParse({}).success).toBe(false);
    expect(UpdateStoreSettingsRequest.safeParse({}).success).toBe(false);
  });
});

describe("AttachFileRequest", () => {
  it("accepts PDF metadata", () => {
    expect(
      AttachFileRequest.parse({ fileName: "notes.PDF", fileSizeBytes: 1024, pageCount: 12 }),
    ).toEqual({ fileName: "notes.PDF", fileSizeBytes: 1024, pageCount: 12 });
  });

  it("rejects non-PDF files and bad sizes", () => {
    expect(AttachFileRequest.safeParse({ fileName: "a.docx", fileSizeBytes: 1 }).success).toBe(
      false,
    );
    expect(AttachFileRequest.safeParse({ fileName: "a.pdf", fileSizeBytes: 0 }).success).toBe(
      false,
    );
  });
});

describe("Slug", () => {
  it("accepts kebab-case only", () => {
    expect(Slug.safeParse("dsa-patterns-2026").success).toBe(true);
    expect(Slug.safeParse("Bad Slug").success).toBe(false);
    expect(Slug.safeParse("double--hyphen").success).toBe(false);
  });
});
