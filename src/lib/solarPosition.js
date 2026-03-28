/**
 * Solar position calculator using the NOAA simplified algorithm.
 * Returns sun azimuth (degrees from North, clockwise) and altitude
 * for a given lat/lon, date, and hour (local solar time approximation).
 *
 * Based on: https://gml.noaa.gov/grad/solcalc/solareqns.PDF
 */

const DEG = Math.PI / 180
const RAD = 180 / Math.PI

/**
 * @param {number} lat  - latitude in degrees
 * @param {number} lon  - longitude in degrees (not used for azimuth, included for future UTC offset)
 * @param {Date}   date - date object
 * @param {number} hour - local hour (0-23, decimals ok)
 * @returns {{ azimuth: number, altitude: number }}
 */
export function solarPosition(lat, lon, date, hour) {
  // Day of year
  const start = new Date(date.getFullYear(), 0, 0)
  const diff = date - start
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24))

  // Fractional year (radians)
  const gamma = (2 * Math.PI / 365) * (dayOfYear - 1 + (hour - 12) / 24)

  // Equation of time (minutes)
  const eqtime = 229.18 * (
    0.000075 +
    0.001868 * Math.cos(gamma) -
    0.032077 * Math.sin(gamma) -
    0.014615 * Math.cos(2 * gamma) -
    0.04089  * Math.sin(2 * gamma)
  )

  // Solar declination (radians)
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148  * Math.sin(3 * gamma)

  // Hour angle (degrees): solar noon = 0
  // Approximate: ignore timezone offset, use lon offset from UTC
  const lonOffset = lon / 15 // hours
  const timeOffset = eqtime / 60 + lonOffset
  const solarHour = hour + timeOffset
  const ha = (solarHour - 12) * 15 // degrees

  const latRad = lat * DEG
  const haRad  = ha  * DEG

  // Solar zenith angle
  const cosZ = (
    Math.sin(latRad) * Math.sin(decl) +
    Math.cos(latRad) * Math.cos(decl) * Math.cos(haRad)
  )
  const zenith  = Math.acos(Math.max(-1, Math.min(1, cosZ))) * RAD
  const altitude = 90 - zenith

  // Solar azimuth (degrees from North, clockwise)
  let azimuth
  if (altitude > 89.9) {
    azimuth = 180 // directly overhead
  } else {
    const cosA = (
      Math.sin(latRad) * Math.cos(zenith * DEG) - Math.sin(decl)
    ) / (Math.cos(latRad) * Math.sin(zenith * DEG))

    azimuth = Math.acos(Math.max(-1, Math.min(1, cosA))) * RAD
    if (ha > 0) azimuth = 360 - azimuth // afternoon: sun west of south
  }

  return { azimuth, altitude }
}

/**
 * Return sun azimuths for the 4 time-of-day periods.
 * @param {number} lat
 * @param {number} lon
 * @param {Date}   date  (defaults to today)
 */
export function sunAzimuthsByPeriod(lat, lon, date = new Date()) {
  return {
    morning:   solarPosition(lat, lon, date, 8),    // 8am
    midday:    solarPosition(lat, lon, date, 12),   // noon
    afternoon: solarPosition(lat, lon, date, 15),   // 3pm
    evening:   solarPosition(lat, lon, date, 18),   // 6pm
  }
}

/**
 * Try to get the user's geolocation. Resolves with {lat, lon} or throws.
 */
export function getGeolocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported by this browser'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      err => reject(new Error(err.message || 'Location access denied')),
      { timeout: 8000 }
    )
  })
}

/**
 * Given a sun azimuth and a "front faces" azimuth, return exposure intensity
 * for a wall/room on any given face of the building.
 *
 * @param {number} sunAzimuth    - sun azimuth in degrees (0=N, 90=E, 180=S, 270=W)
 * @param {number} frontAzimuth  - direction the front of the house faces (degrees)
 * @param {number} altitude      - sun altitude above horizon (negative = below horizon)
 */
export function exposureIntensity(sunAzimuth, frontAzimuth, altitude) {
  if (altitude <= 0) return 'none' // sun below horizon

  // Angle difference between sun and front of house
  const diff = Math.abs(((sunAzimuth - frontAzimuth + 540) % 360) - 180)
  // diff=0   → sun shining directly onto front face
  // diff=180 → sun behind house

  if (diff <= 60)  return 'direct'
  if (diff <= 110) return 'partial'
  return 'indirect'
}

/** Named US cities for the quick-pick dropdown */
export const CITY_PRESETS = [
  { label: 'New York, NY',      lat: 40.71, lon: -74.01 },
  { label: 'Los Angeles, CA',   lat: 34.05, lon: -118.24 },
  { label: 'Chicago, IL',       lat: 41.88, lon: -87.63 },
  { label: 'Houston, TX',       lat: 29.76, lon: -95.37 },
  { label: 'Phoenix, AZ',       lat: 33.45, lon: -112.07 },
  { label: 'Philadelphia, PA',  lat: 39.95, lon: -75.16 },
  { label: 'San Antonio, TX',   lat: 29.42, lon: -98.49 },
  { label: 'San Diego, CA',     lat: 32.72, lon: -117.16 },
  { label: 'Dallas, TX',        lat: 32.78, lon: -96.80 },
  { label: 'San Jose, CA',      lat: 37.34, lon: -121.89 },
  { label: 'Denver, CO',        lat: 39.74, lon: -104.98 },
  { label: 'Seattle, WA',       lat: 47.61, lon: -122.33 },
  { label: 'Miami, FL',         lat: 25.77, lon: -80.19 },
  { label: 'Minneapolis, MN',   lat: 44.98, lon: -93.27 },
  { label: 'Portland, OR',      lat: 45.52, lon: -122.68 },
]
