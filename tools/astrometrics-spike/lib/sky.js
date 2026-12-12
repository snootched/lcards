/**
 * Spike: sun and moon position from the time and the Home Assistant
 * location (hass.config.latitude / longitude). Home Assistant gives the sun
 * (sun.sun azimuth, elevation) but only the moon's phase (moon integration),
 * so the moon is computed here: a low-precision series (the main lunar
 * terms), no refraction. Azimuth: degrees clockwise from north.
 */
const RAD = Math.PI / 180;
const J2000 = 2451545;
const days = (date) => date.valueOf() / 86400000 + 2440587.5 - J2000;
const OBLIQ = 23.4397 * RAD;

const raOf = (l, b) => Math.atan2(Math.sin(l) * Math.cos(OBLIQ) - Math.tan(b) * Math.sin(OBLIQ), Math.cos(l));
const decOf = (l, b) => Math.asin(Math.sin(b) * Math.cos(OBLIQ) + Math.cos(b) * Math.sin(OBLIQ) * Math.sin(l));
const sidereal = (d, lw) => RAD * (280.16 + 360.9856235 * d) - lw;

function horizontal(ra, dec, d, lat, lon) {
  const H = sidereal(d, -lon * RAD) - ra;
  const phi = lat * RAD;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
  return { azimuth: ((az / RAD + 180) % 360 + 360) % 360, altitude: alt / RAD, H };
}

function sunEcliptic(d) {
  const M = RAD * (357.5291 + 0.98560028 * d);
  const C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  return { l: M + C + RAD * 102.9372 + Math.PI, M };
}

export function sunPosition(date, lat, lon) {
  const d = days(date);
  const { l } = sunEcliptic(d);
  return horizontal(raOf(l, 0), decOf(l, 0), d, lat, lon);
}

/** Geocentric moon: ecliptic longitude/latitude (main terms), distance km */
function moonEcliptic(d) {
  const T = d / 36525;
  const Lp = RAD * (218.3164477 + 481267.88123421 * T);
  const D = RAD * (297.8501921 + 445267.1114034 * T);
  const M = RAD * (357.5291092 + 35999.0502909 * T);
  const Mp = RAD * (134.9633964 + 477198.8675055 * T);
  const F = RAD * (93.272095 + 483202.0175233 * T);
  const l = Lp + RAD * (6.288774 * Math.sin(Mp) + 1.274027 * Math.sin(2 * D - Mp) + 0.658314 * Math.sin(2 * D)
    + 0.213618 * Math.sin(2 * Mp) - 0.185116 * Math.sin(M) - 0.114332 * Math.sin(2 * F)
    + 0.058793 * Math.sin(2 * D - 2 * Mp) + 0.057066 * Math.sin(2 * D - M - Mp) + 0.053322 * Math.sin(2 * D + Mp)
    + 0.045758 * Math.sin(2 * D - M) - 0.040923 * Math.sin(M - Mp) - 0.03472 * Math.sin(D) - 0.030383 * Math.sin(M + Mp));
  const b = RAD * (5.128122 * Math.sin(F) + 0.280602 * Math.sin(Mp + F) + 0.277693 * Math.sin(Mp - F)
    + 0.173237 * Math.sin(2 * D - F) + 0.055413 * Math.sin(2 * D - Mp + F) + 0.046271 * Math.sin(2 * D - Mp - F));
  const dist = 385000.56 - 20905.355 * Math.cos(Mp) - 3699.111 * Math.cos(2 * D - Mp) - 2955.968 * Math.cos(2 * D) - 569.925 * Math.cos(2 * Mp);
  // Of-date longitude back to the J2000 frame the sidereal time above uses
  return { l: l - RAD * 1.396971 * T, b, dist };
}

export function moonPosition(date, lat, lon) {
  const d = days(date);
  const m = moonEcliptic(d);
  const ra = raOf(m.l, m.b), dec = decOf(m.l, m.b);
  const h = horizontal(ra, dec, d, lat, lon);
  // Topocentric parallax (the moon is close: up to about 1 degree)
  const altitude = h.altitude - (Math.asin(6378.14 / m.dist) / RAD) * Math.cos(h.altitude * RAD);
  // Illumination from the sun-moon elongation
  const s = sunEcliptic(d);
  const sra = raOf(s.l, 0), sdec = decOf(s.l, 0);
  const phi = Math.acos(Math.sin(sdec) * Math.sin(dec) + Math.cos(sdec) * Math.cos(dec) * Math.cos(sra - ra));
  const inc = Math.atan2(149598000 * Math.sin(phi), m.dist - 149598000 * Math.cos(phi));
  const fraction = (1 + Math.cos(inc)) / 2;
  // Waxing when the moon is east of the sun
  const waxing = Math.sin(ra - sra) > 0;
  return { azimuth: h.azimuth, altitude, distance: m.dist, fraction, waxing };
}
