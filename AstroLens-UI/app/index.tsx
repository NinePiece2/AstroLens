import React, { useEffect, useState, useRef } from 'react';
import { StyleSheet, View, Text, SafeAreaView } from 'react-native';
import * as Location from 'expo-location';
import { Magnetometer, Accelerometer } from 'expo-sensors';
import SkyView from '../components/SkyView';
import SearchBar from '../components/SearchBar';
import { computePointingCelestial, angularSeparation } from '../utils/astro';
import Constants from 'expo-constants';

const API_BASE = Constants.expoConfig?.extra?.API_BASE;
console.log("API_BASE:", API_BASE);

type Heading = { azimuth: number; altitude: number };
type CelestialObject = {
  id: string;
  name: string;
  type?: string;
  ra: number;
  dec: number;
  sep?: number;
};

export default function App() {
  const [location, setLocation] = useState<Location.LocationObjectCoords | null>(null);
  const [heading, setHeading] = useState<Heading>({ azimuth: 0, altitude: 0 });
  const [objects, setObjects] = useState<CelestialObject[]>([]);
  const [nearby, setNearby] = useState<CelestialObject[]>([]);
  const [query, setQuery] = useState('');
  const magRef = useRef({ x: 0, y: 0, z: 0 });
  const accRef = useRef({ x: 0, y: 0, z: 0 });

  // 🌍 Load device location & sensors
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({});
      setLocation(loc.coords);
    })();

    const magSub = Magnetometer.addListener(m => {
      magRef.current = m;
      computeHeading();
    });
    Magnetometer.setUpdateInterval(200);

    const accSub = Accelerometer.addListener(a => {
      accRef.current = a;
      computeHeading();
    });
    Accelerometer.setUpdateInterval(200);

    return () => {
      magSub?.remove();
      accSub?.remove();
    };
  }, []);

  // 🔹 Compute heading from sensors
  function computeHeading() {
    const m = magRef.current;
    const a = accRef.current;

    const az = Math.atan2(m.y, m.x);
    const pitch = Math.atan2(-a.x, Math.sqrt(a.y * a.y + a.z * a.z));

    const azDeg = (az * 180 / Math.PI + 360) % 360;
    const altDeg = pitch * 180 / Math.PI;
    setHeading({ azimuth: azDeg, altitude: altDeg });
  }

  // 🔹 Update nearby objects based on heading
  useEffect(() => {
    if (!location || objects.length === 0) return;

    const now = new Date();
    const { ra, dec } = computePointingCelestial(
      heading.azimuth,
      heading.altitude,
      location.latitude,
      location.longitude,
      now
    );

    const matches = objects
      .map(o => ({ ...o, sep: angularSeparation(ra, dec, o.ra, o.dec) }))
      .filter(o => (o.sep ?? 999) <= 3)
      .sort((a, b) => (a.sep ?? 999) - (b.sep ?? 999));

    setNearby(matches);
  }, [heading, location, objects]);

  // 🔹 Search objects via backend
  useEffect(() => {
    if (query.trim().length === 0) {
      setObjects([]);
      setNearby([]);
      return;
    }

    (async () => {
      const obj = await searchCelestialObject(query);
      if (obj && obj.ra !== undefined && obj.dec !== undefined) {
        const result: CelestialObject = {
          id: obj.spk_id || query,
          name: obj.name,
          type: "comet/asteroid",
          ra: obj.ra,
          dec: obj.dec,
          sep: 0
        };
        setObjects([result]);
        setNearby([result]);
      } else {
        setObjects([]);
        setNearby([]);
      }
    })();
  }, [query]);

  return (
    <SafeAreaView style={styles.container}>
      <SkyView heading={heading} location={location} nearby={nearby} />
      <View style={styles.bottom}>
        <SearchBar query={query} setQuery={setQuery} />
        <View style={{ padding: 8 }}>
          <Text style={{ color: '#ddd' }}>
            Azimuth: {heading.azimuth.toFixed(1)}° Altitude: {heading.altitude.toFixed(1)}°
          </Text>
          <Text style={{ color: '#ddd' }}>Nearby: {nearby.length}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});

// 🔹 API helper functions
export async function searchCelestialObject(query: string) {
  // First, search by name or designation
  const res = await fetch(`${API_BASE}/api/search?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('Failed to fetch celestial object');
  const data = await res.json();

  // Then, fetch RA/Dec from HORIZONS if possible
  if (data.spk_id) {
    try {
      const horRes = await fetch(`${API_BASE}/api/horizons/${encodeURIComponent(data.spk_id)}`);
      if (horRes.ok) {
        const horData = await horRes.json();
        return { ...data, ra: horData.ra, dec: horData.dec };
      }
    } catch (err) {
      console.warn("Failed to fetch RA/Dec from HORIZONS", err);
    }
  }

  return { ...data, ra: 0, dec: 0 };
}
