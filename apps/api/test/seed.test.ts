import { beforeEach, describe, expect, it } from "vitest";
import { seed, seedProducts } from "../prisma/seed";
import { verifyPassword } from "../src/auth/password";
import { db } from "../src/lib/db";
import { resetDb } from "./helpers";

const admin = { adminEmail: " Admin@Example.com ", adminPassword: "seed-password-1" };

beforeEach(resetDb);

describe("seed", () => {
  it("creates 1 admin, the store settings and 6 products (4 published, 2 drafts)", async () => {
    await seed(db, admin);

    const users = await db.user.findMany();
    expect(users).toHaveLength(1);
    expect(users[0]).toMatchObject({ email: "admin@example.com", role: "ADMIN" });
    expect(await verifyPassword("seed-password-1", users[0]!.passwordHash)).toBe(true);

    expect(await db.storeSettings.count()).toBe(1);

    const products = await db.product.findMany();
    expect(products).toHaveLength(6);
    expect(products.filter((p) => p.status === "PUBLISHED")).toHaveLength(4);
    expect(products.filter((p) => p.status === "DRAFT")).toHaveLength(2);
    for (const p of products) {
      expect(Number.isInteger(p.priceCents) && p.priceCents > 0).toBe(true);
      expect(p.currency).toBe("INR");
    }
    for (const p of products.filter((p) => p.status === "PUBLISHED")) {
      expect(p.fileKey).toBe(`mock/seed/${p.slug}.pdf`);
      expect(p.fileName).toBeTruthy();
      expect(p.fileSizeBytes).toBeGreaterThan(0);
      expect(p.pageCount).toBeGreaterThan(0);
    }
  });

  it("does not overwrite the admin's edits to seeded products or store settings when re-run", async () => {
    await seed(db, admin);
    const slug = seedProducts[0]!.slug;
    await db.product.update({
      where: { slug },
      data: { title: "Edited by the admin", priceCents: 12300, status: "DRAFT" },
    });
    await db.storeSettings.update({ where: { id: "default" }, data: { storeName: "My Store" } });

    await seed(db, admin);

    const product = await db.product.findUniqueOrThrow({ where: { slug } });
    expect(product).toMatchObject({
      title: "Edited by the admin",
      priceCents: 12300,
      status: "DRAFT",
    });
    expect((await db.storeSettings.findUniqueOrThrow({ where: { id: "default" } })).storeName).toBe(
      "My Store",
    );
    expect(await db.product.count()).toBe(6);
  });

  it("re-creates a seeded product the admin deleted", async () => {
    await seed(db, admin);
    await db.product.delete({ where: { slug: seedProducts[1]!.slug } });
    await seed(db, admin);
    expect(await db.product.count()).toBe(6);
  });

  it("refuses to run without admin credentials", async () => {
    await expect(seed(db, { adminEmail: "", adminPassword: "x" })).rejects.toThrow(/ADMIN_EMAIL/);
  });
});
