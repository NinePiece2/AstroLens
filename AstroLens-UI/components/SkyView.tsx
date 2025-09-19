import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import type { LocationObjectCoords } from 'expo-location';

type Heading = { azimuth: number; altitude: number };
type CelestialObject = {
  id: string;
  name: string;
  type?: string;
  ra: number;
  dec: number;
  sep?: number;
};

interface Props {
  heading: Heading;
  location: LocationObjectCoords | null;
  nearby: CelestialObject[];
}

export default function SkyView({ heading, location, nearby }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.hud}>
        <Text style={styles.hudText}>Point your device at the sky</Text>
        <Text style={styles.hudTextSmall}>
          Latitude: {location ? location.latitude.toFixed(4) : '...'}  Lon:{' '}
          {location ? location.longitude.toFixed(4) : '...'}
        </Text>
      </View>

      <View style={styles.listContainer}>
        <FlatList
          data={nearby}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={styles.item}>
              <Text style={styles.title}>
                {item.name} {item.type && `(${item.type})`}
              </Text>
              <Text style={styles.subtitle}>
                RA: {item.ra.toFixed(3)}° Dec: {item.dec.toFixed(3)}° sep:{' '}
                {item.sep?.toFixed(2)}°
              </Text>
            </View>
          )}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hud: { padding: 16, alignItems: 'center' },
  hudText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  hudTextSmall: { color: '#bbb', fontSize: 12 },
  listContainer: { flex: 1, paddingTop: 12 },
  item: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#222' },
  title: { color: '#fff', fontSize: 16 },
  subtitle: { color: '#aaa', fontSize: 12 },
});
