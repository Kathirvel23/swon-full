/**
 * Area-centroid coordinates for the map layer of the worker discovery screen.
 *
 * Provenance: `Backend/prisma/migrations/20260925150000_area_coordinates` —
 * the SAME values seeded into every SWON database (dev / test / production).
 * They are real reference data, not mock opportunity data: every plotted job
 * is real and comes from `GET /jobs`; this table only answers "where is that
 * job's service area" on the client.
 *
 * Why it exists: the API intentionally never returns coordinates to workers
 * (architecture §18 — exact job coordinates are shared post-hire only), and
 * neither `/jobs` nor `/catalog` expose the coarse area centroid today
 * (`JobCard` carries `area: { publicId, name }` only). An area centroid is
 * already the platform's V1 precision ("~4 km away" distance badge), so
 * plotting markers on it discloses nothing new.
 *
 * Recommended follow-up (backend, not this task): add `lat`/`lng` to the
 * `GET /catalog` area payload (25 rows, public reference data) and delete
 * this file — the screen reads through `areaPointFor()` either way.
 */

export interface AreaPoint {
  lat: number;
  lng: number;
}

/** service-area publicId → centroid (CBE + TUP launch footprint, V1). */
export const AREA_POINTS: Record<string, AreaPoint> = {
  area_cbe_gandhipuram: { lat: 11.017, lng: 76.973 },
  area_cbe_ganapathy: { lat: 11.032, lng: 76.967 },
  area_cbe_peelamedu: { lat: 11.045, lng: 77.006 },
  area_cbe_rs_puram: { lat: 11.005, lng: 76.982 },
  area_cbe_saibaba_colony: { lat: 11.024, lng: 76.953 },
  area_cbe_race_course: { lat: 11.003, lng: 76.991 },
  area_cbe_singanallur: { lat: 11.0087, lng: 77.056 },
  area_cbe_kuniamuthur: { lat: 10.976, lng: 76.96 },
  area_cbe_kuniamuthur_idc: { lat: 10.969, lng: 76.954 },
  area_cbe_pollachi_road: { lat: 10.956, lng: 76.964 },
  area_cbe_sidco_kurichi: { lat: 10.977, lng: 76.985 },
  area_cbe_ukkadam: { lat: 10.985, lng: 76.956 },
  area_cbe_vadavalli: { lat: 11.03, lng: 76.914 },
  area_cbe_perur: { lat: 11.014, lng: 76.927 },
  area_cbe_sulur: { lat: 11.077, lng: 77.076 },
  area_tup_avinashi_road: { lat: 11.113, lng: 77.267 },
  area_tup_kangeyam_road: { lat: 11.106, lng: 77.301 },
  area_tup_gandhipuram: { lat: 11.1055, lng: 77.342 },
  area_tup_royapuram: { lat: 11.1155, lng: 77.3345 },
  area_tup_nallur: { lat: 11.126, lng: 77.319 },
  area_tup_mangalam: { lat: 11.0825, lng: 77.354 },
  area_tup_vellalapatti: { lat: 11.13, lng: 77.35 },
  area_tup_udumalpet_road: { lat: 11.0785, lng: 77.293 },
  area_tup_palladam_road: { lat: 11.1435, lng: 77.2915 },
  area_tup_chinniyampalayam: { lat: 11.1585, lng: 77.3135 },
};

/** centroid of a job's service area, or null when outside the launch area. */
export const areaPointFor = (areaPublicId: string | undefined): AreaPoint | null =>
  (areaPublicId ? AREA_POINTS[areaPublicId] : null) ?? null;
