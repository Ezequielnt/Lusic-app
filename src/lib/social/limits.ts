/** Profile field limits, shared by the settings form and the server action. */
export const PROFILE_LIMITS = { name: 60, bio: 300 } as const;

/** Matches Better Auth's default username rules (3–30 chars, letters, digits, "_" and "."). */
export const USERNAME_PATTERN = /^[a-zA-Z0-9_.]{3,30}$/;

/** Box (album list) limits, shared by the forms and the server actions. */
export const BOX_LIMITS = { title: 100, description: 1000, albums: 100, comment: 1000 } as const;

/** Listening diary limits, shared by the album page form and the server action. */
export const DIARY_LIMITS = { note: 500 } as const;
