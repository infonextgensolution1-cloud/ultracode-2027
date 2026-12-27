/** The NGMS Business Control workspace belongs to the single owner account. */
export type AdminAccessUser = { role?: string } | null | undefined;

export function canAccessAdmin(user: AdminAccessUser): boolean {
  return user?.role === "owner";
}
