export const ALLOWED_LOCATION_IDS = [
  'pos-satpam',
  'ruang-pengajaran',
  'upt-lab',
] as const;

export type AllowedLocationId = (typeof ALLOWED_LOCATION_IDS)[number];

export const INVALID_LOCATION_ERROR =
  'Pilihan tempat hanya diperbolehkan: Pos Satpam, Ruang Pengajaran, atau UPT Lab.';

export function isAllowedLocationId(id: string): id is AllowedLocationId {
  return (ALLOWED_LOCATION_IDS as readonly string[]).includes(id);
}
