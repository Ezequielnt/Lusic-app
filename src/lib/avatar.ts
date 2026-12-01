/*
 * Profile photos live on Cloudinary under lusic/avatars/. `user.image` stores the
 * original's delivery URL; pages ask for a resized copy by adding a transformation.
 * Anything else in `user.image` is ignored, so only our own uploads are ever shown.
 */

export const AVATAR_FOLDER = "lusic/avatars";
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

const AVATAR_URL = /^https:\/\/res\.cloudinary\.com\/([a-z0-9_-]+)\/image\/upload\/(v\d+\/lusic\/avatars\/[A-Za-z0-9_-]+)\.(jpg|png|webp)$/;

/** The avatar at `px` pixels square (cropped around the face, best format), or null. */
export function avatarUrl(image: string | null | undefined, px: number) {
  const match = image ? AVATAR_URL.exec(image) : null;
  if (!match) return null;
  const [, cloud, path] = match;
  return `https://res.cloudinary.com/${cloud}/image/upload/c_fill,g_face,w_${px},h_${px},f_auto,q_auto/${path}`;
}

/** The public id (folder + name) of a stored avatar URL, for deleting it. */
export function avatarPublicId(image: string | null | undefined) {
  const match = image ? AVATAR_URL.exec(image) : null;
  return match ? match[2].replace(/^v\d+\//, "") : null;
}
