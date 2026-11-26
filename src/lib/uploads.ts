/**
 * Image upload limit for one product save. Vercel rejects request bodies over
 * 4.5 MB, so all files picked in one save must fit in 4 MB.
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "4 MB";
