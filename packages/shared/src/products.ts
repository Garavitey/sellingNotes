import { z } from "zod";
import { Currency, HttpUrl, Id, IsoDateTime, ProductPriceCents, Slug } from "./common";

/** Product types. Only PDFs for now. */
export const ProductType = z.enum(["PDF"]);
export type ProductType = z.infer<typeof ProductType>;

export const ProductStatus = z.enum(["DRAFT", "PUBLISHED"]);
export type ProductStatus = z.infer<typeof ProductStatus>;

export const PageCount = z.number().int().positive().max(100_000);

/** 200 MB. The upload is mocked, but keep the metadata believable. */
export const MAX_FILE_SIZE_BYTES = 200 * 1024 * 1024;

/**
 * A product as buyers and visitors see it. Only PUBLISHED products are ever returned
 * by the public endpoints. The storage key is never exposed here.
 */
export const PublicProduct = z.object({
  id: Id,
  slug: Slug,
  title: z.string(),
  description: z.string(),
  priceCents: ProductPriceCents,
  currency: Currency,
  type: ProductType,
  coverImageUrl: z.url().nullable(),
  pageCount: z.number().int().nullable(),
  fileSizeBytes: z.number().int().nullable(),
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime,
});
export type PublicProduct = z.infer<typeof PublicProduct>;

/** A product as the admin sees it: drafts included, with the mock file details. */
export const AdminProduct = PublicProduct.extend({
  status: ProductStatus,
  fileKey: z.string().nullable(),
  fileName: z.string().nullable(),
});
export type AdminProduct = z.infer<typeof AdminProduct>;

// ---------- Public ----------

/** GET /api/products: published products, newest first. */
export const ProductListResponse = z.object({ products: z.array(PublicProduct) });
export type ProductListResponse = z.infer<typeof ProductListResponse>;

/** GET /api/products/:slug: one published product, or 404. */
export const ProductResponse = z.object({ product: PublicProduct });
export type ProductResponse = z.infer<typeof ProductResponse>;

// ---------- Admin ----------

const ProductTitle = z.string().trim().min(1, "Enter a title").max(160);
const ProductDescription = z.string().trim().max(10_000);

/**
 * POST /api/admin/products. The slug is generated from the title.
 * New products always start as DRAFT: a product can't be published until it has a file.
 */
export const CreateProductRequest = z.object({
  title: ProductTitle,
  description: ProductDescription.default(""),
  priceCents: ProductPriceCents,
  currency: Currency.default("INR"),
  type: ProductType.default("PDF"),
  coverImageUrl: HttpUrl.nullable().optional(),
  pageCount: PageCount.nullable().optional(),
});
export type CreateProductRequest = z.input<typeof CreateProductRequest>;

/**
 * PATCH /api/admin/products/:id. Send only the fields to change.
 * Publish or unpublish by setting `status`. Publishing a product with no file returns 400.
 * Changing the title does not change the slug, so links keep working.
 */
export const UpdateProductRequest = z
  .object({
    title: ProductTitle,
    description: ProductDescription,
    priceCents: ProductPriceCents,
    currency: Currency,
    coverImageUrl: HttpUrl.nullable(),
    pageCount: PageCount.nullable(),
    status: ProductStatus,
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Send at least one field to update");
export type UpdateProductRequest = z.infer<typeof UpdateProductRequest>;

/**
 * POST /api/admin/products/:id/file: mock upload. Only metadata is sent; no bytes.
 * The API calls `mockFileStorage.save()` and stores the returned `fileKey`.
 */
export const AttachFileRequest = z.object({
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(255)
    .regex(/\.pdf$/i, "Choose a PDF file"),
  fileSizeBytes: z.number().int().positive().max(MAX_FILE_SIZE_BYTES, "The file is too large"),
  pageCount: PageCount.optional(),
});
export type AttachFileRequest = z.infer<typeof AttachFileRequest>;

/** GET /api/admin/products: all products, drafts included, newest first. */
export const AdminProductListResponse = z.object({ products: z.array(AdminProduct) });
export type AdminProductListResponse = z.infer<typeof AdminProductListResponse>;

/**
 * Response of GET, POST and PATCH on /api/admin/products[/:id] and of
 * POST /api/admin/products/:id/file. DELETE /api/admin/products/:id returns 204 with no body.
 */
export const AdminProductResponse = z.object({ product: AdminProduct });
export type AdminProductResponse = z.infer<typeof AdminProductResponse>;
