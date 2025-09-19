# AstroLens — React Native (Expo)

**AstroLens** lets you frame the universe through your phone. Point your device at the sky and see which stars, galaxies, nebulae, and planets you’re looking at.

## Features
- Real-time pointing using sensors (magnetometer + accelerometer).
- Converts azimuth/altitude to celestial coordinates (RA/Dec).
- Finds nearby catalog objects and highlights them.
- Search bar to locate specific objects.
- Expandable: integrate NASA APIs or other astronomical catalogs.

## Limitations
- Sensor fusion is simplistic; production should use full device motion fusion.
- Catalog is small (Sirius, Vega, M31, etc.).
- Magnetic declination correction is minimal.

## Run
```bash
npm install
npm run start
