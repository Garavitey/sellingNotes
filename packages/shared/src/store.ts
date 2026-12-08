import { z } from "zod";
import { HttpUrl } from "./common";

/** The single StoreSettings row. */
export const StoreSettings = z.object({
  storeName: z.string(),
  tagline: z.string(),
  about: z.string(),
  avatarUrl: z.url().nullable(),
});
export type StoreSettings = z.infer<typeof StoreSettings>;

/** GET /api/store */
export const StoreSettingsResponse = z.object({ store: StoreSettings });
export type StoreSettingsResponse = z.infer<typeof StoreSettingsResponse>;

/** PATCH /api/admin/store (admin). Send only the fields to change. `avatarUrl: null` clears it. */
export const UpdateStoreSettingsRequest = z
  .object({
    storeName: z.string().trim().min(1).max(80),
    tagline: z.string().trim().max(160),
    about: z.string().trim().max(5000),
    avatarUrl: HttpUrl.nullable(),
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Send at least one field to update");
export type UpdateStoreSettingsRequest = z.infer<typeof UpdateStoreSettingsRequest>;
