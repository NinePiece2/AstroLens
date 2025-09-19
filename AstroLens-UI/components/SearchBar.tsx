import React from 'react';
import { View, TextInput, StyleSheet } from 'react-native';

interface Props {
  query: string;
  setQuery: (q: string) => void;
}

export default function SearchBar({ query, setQuery }: Props) {
  return (
    <View style={styles.container}>
      <TextInput
        placeholder="Search for object (e.g. Sirius, M31, Orion Nebula)"
        placeholderTextColor="#999"
        style={styles.input}
        value={query}
        onChangeText={setQuery}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 8, backgroundColor: 'rgba(0,0,0,0.6)' },
  input: { backgroundColor: '#111', color: '#fff', padding: 10, borderRadius: 8 },
});
