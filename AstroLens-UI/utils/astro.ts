// Basic astronomical utilities. Angles in degrees where noted.

export function toRadians(d: number): number {
  return d * Math.PI / 180;
}
export function toDegrees(r: number): number {
  return r * 180 / Math.PI;
}

// Compute days since J2000.0
export function daysSinceJ2000(date: Date): number {
  const Y = date.getUTCFullYear();
  const M = date.getUTCMonth() + 1;
  const D =
    date.getUTCDate() +
    date.getUTCHours() / 24 +
    date.getUTCMinutes() / 1440 +
    date.getUTCSeconds() / 86400;

  let y = Y;
  let m = M;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  const JD =
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    D +
    B -
    1524.5;
  return JD - 2451545.0;
}

// Greenwich Mean Sidereal Time in degrees
export function gmstDegrees(date: Date): number {
  const d = daysSinceJ2000(date);
  const gmstHours = 18.697374558 + 24.06570982441908 * d;
  const gmst = ((gmstHours % 24) + 24) % 24;
  return gmst * 15;
}

// Convert pointing azimuth (deg from north) + altitude (deg) to RA/Dec
export function computePointingCelestial(
  azimuthDeg: number,
  altitudeDeg: number,
  latDeg: number,
  lonDeg: number,
  date: Date
): { ra: number; dec: number } {
  const az = toRadians(azimuthDeg);
  const alt = toRadians(altitudeDeg);
  const lat = toRadians(latDeg);

  const sinDec =
    Math.sin(alt) * Math.sin(lat) +
    Math.cos(alt) * Math.cos(lat) * Math.cos(az);
  const dec = Math.asin(Math.max(-1, Math.min(1, sinDec)));

  const cosHA =
    (Math.sin(alt) - Math.sin(lat) * Math.sin(dec)) /
    (Math.cos(lat) * Math.cos(dec));
  let HA = Math.acos(Math.max(-1, Math.min(1, cosHA)));
  if (Math.sin(az) > 0) HA = 2 * Math.PI - HA;

  const HAdeg = toDegrees(HA);
  const gst = gmstDegrees(date);
  const lstNorm = (gst + lonDeg) % 360;

  const raDeg = (lstNorm - HAdeg + 360) % 360;
  const decDeg = toDegrees(dec);
  return { ra: raDeg, dec: decDeg };
}

// angular separation between two RA/Decs in degrees
export function angularSeparation(
  ra1Deg: number,
  dec1Deg: number,
  ra2Deg: number,
  dec2Deg: number
): number {
  const ra1 = toRadians(ra1Deg);
  const ra2 = toRadians(ra2Deg);
  const dec1 = toRadians(dec1Deg);
  const dec2 = toRadians(dec2Deg);

  const d = Math.acos(
    Math.sin(dec1) * Math.sin(dec2) +
      Math.cos(dec1) * Math.cos(dec2) * Math.cos(ra1 - ra2)
  );
  return toDegrees(d);
}
