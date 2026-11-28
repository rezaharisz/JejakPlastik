// Region levels in picker order. Codes follow Kepmendagri (e.g. 33.74.01.1001).
export const REGION_LEVELS = Object.freeze([
  { key: 'provinsi', label: 'region.provinsi', placeholder: 'region.chooseProvinsi' },
  { key: 'kota', label: 'region.kota', placeholder: 'region.chooseKota' },
  { key: 'kecamatan', label: 'region.kecamatan', placeholder: 'region.chooseKecamatan' },
  { key: 'kelurahan', label: 'region.kelurahan', placeholder: 'region.chooseKelurahan' },
]);

// The app starts in Semarang (the pilot city); people elsewhere just change the first two fields.
export const DEFAULT_REGION = Object.freeze({
  provinsi: { code: '33', name: 'Jawa Tengah' },
  kota: { code: '33.74', name: 'Kota Semarang' },
  kecamatan: null,
  kelurahan: null,
});

/** Picker value -> the area names the server returns for a user ({ kelurahan, kecamatan, kota, provinsi }). */
export const areaFromPicker = value => ({
  provinsi: value.provinsi?.name ?? null,
  kota: value.kota?.name ?? null,
  kecamatan: value.kecamatan?.name ?? null,
  kelurahan: value.kelurahan?.name ?? null,
});

/** "Kelurahan, Kecamatan" for lists and subtitles; '-' when unknown. */
export const areaLabel = area =>
  [area?.kelurahan, area?.kecamatan].filter(Boolean).join(', ') || '-';

/** Full line for a profile: "Kelurahan, Kecamatan, Kota, Provinsi". */
export const areaFull = area =>
  [area?.kelurahan, area?.kecamatan, area?.kota, area?.provinsi].filter(Boolean).join(', ') || '-';

/** "Jl. Ngesrep Timur V No. 12, RT 003/RW 007, 50275"; '-' when empty. */
export const formatStreet = street => {
  if (!street?.line) return '-';
  const rtrw = street.rt || street.rw ? `RT ${street.rt ?? '-'}/RW ${street.rw ?? '-'}` : null;
  return [street.line, rtrw, street.postalCode].filter(Boolean).join(', ');
};
