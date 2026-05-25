import { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import openDB from './db';

const DARK_MODE_KEY = '@darkMode';

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);

  const db = openDB();

  // ─── 1. Ao abrir o app: carrega tema e localizações salvas ───────────────────
  useEffect(() => {
    loadDarkModePreference();
    loadLocationsFromDB();
  }, []);

  // ─── AsyncStorage: salvar/carregar preferência de dark mode ─────────────────

  const loadDarkModePreference = async () => {
    try {
      const value = await AsyncStorage.getItem(DARK_MODE_KEY);
      if (value !== null) {
        setIsDarkMode(JSON.parse(value));
      }
    } catch (e) {
      console.error('Erro ao carregar preferência de tema:', e);
    }
  };

  const saveDarkModePreference = async (value) => {
    try {
      await AsyncStorage.setItem(DARK_MODE_KEY, JSON.stringify(value));
    } catch (e) {
      console.error('Erro ao salvar preferência de tema:', e);
    }
  };

  const toggleDarkMode = (value) => {
    setIsDarkMode(value);
    saveDarkModePreference(value);
  };

  // ─── expo-sqlite: carregar e inserir localizações ────────────────────────────

  const loadLocationsFromDB = () => {
    try {
      const rows = db.getAllSync('SELECT * FROM locations ORDER BY id DESC', []);
      setLocations(rows);
    } catch (e) {
      console.error('Erro ao carregar localizações:', e);
    }
  };

  const saveLocationToDB = (latitude, longitude) => {
    try {
      const createdAt = new Date().toLocaleString('pt-BR');
      db.withTransactionSync(() => {
        db.runSync(
          'INSERT INTO locations (latitude, longitude, created_at) VALUES (?, ?, ?)',
          [latitude, longitude, createdAt]
        );
      });
      loadLocationsFromDB(); // Atualiza a lista após inserir
    } catch (e) {
      console.error('Erro ao salvar localização:', e);
    }
  };

  // ─── expo-location: solicitar permissão e capturar localização ──────────────

  const captureLocation = async () => {
    setLoading(true);
    try {
      // Solicita permissão de localização em foreground
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert(
          'Permissão negada',
          'Precisamos de acesso à sua localização para continuar.'
        );
        return;
      }

      // Obtém a posição atual
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const { latitude, longitude } = position.coords;
      saveLocationToDB(latitude, longitude);
    } catch (e) {
      Alert.alert('Erro', 'Não foi possível obter a localização.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // ─── Estilos dinâmicos baseados no tema ──────────────────────────────────────

  const theme = isDarkMode ? darkTheme : lightTheme;

  // ─── Renderização ────────────────────────────────────────────────────────────

  const renderItem = ({ item, index }) => (
    <View style={[styles.card, theme.card]}>
      <Text style={[styles.cardIndex, theme.cardIndex]}>#{item.id}</Text>
      <Text style={[styles.cardText, theme.text]}>
        Latitude: {item.latitude.toFixed(6)}
      </Text>
      <Text style={[styles.cardText, theme.text]}>
        Longitude: {item.longitude.toFixed(6)}
      </Text>
      <Text style={[styles.cardDate, theme.subtext]}>{item.created_at}</Text>
    </View>
  );

  return (
    <View style={[styles.container, theme.container]}>
      {/* Header */}
      <View style={[styles.header, theme.header]}>
        <Text style={[styles.title, theme.title]}>My Location</Text>
        <View style={styles.switchRow}>
          <Text style={[styles.switchLabel, theme.text]}>
            {isDarkMode ? '🌙 Dark' : '☀️ Light'}
          </Text>
          <Switch
            value={isDarkMode}
            onValueChange={toggleDarkMode}
            trackColor={{ false: '#ccc', true: '#4a90d9' }}
            thumbColor={isDarkMode ? '#fff' : '#fff'}
          />
        </View>
      </View>

      {/* Botão capturar localização */}
      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={captureLocation}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>📍 Capturar Localização</Text>
        )}
      </TouchableOpacity>

      {/* Lista de localizações */}
      {locations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, theme.subtext]}>
            Nenhuma localização capturada ainda.
          </Text>
        </View>
      ) : (
        <FlatList
          data={locations}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

// ─── Estilos ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  switchLabel: {
    fontSize: 14,
  },
  button: {
    backgroundColor: '#2e86de',
    margin: 20,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 3,
  },
  buttonDisabled: {
    backgroundColor: '#7fb3e8',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  card: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
  },
  cardIndex: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  cardText: {
    fontSize: 14,
    marginBottom: 2,
  },
  cardDate: {
    fontSize: 12,
    marginTop: 6,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
  },
});

// ─── Temas ───────────────────────────────────────────────────────────────────

const lightTheme = {
  container: { backgroundColor: '#f0f4f8' },
  header: { borderBottomColor: '#dde3ea' },
  title: { color: '#1a1a2e' },
  text: { color: '#2d3436' },
  subtext: { color: '#636e72' },
  card: { backgroundColor: '#ffffff' },
  cardIndex: { color: '#2e86de' },
};

const darkTheme = {
  container: { backgroundColor: '#1a1a2e' },
  header: { borderBottomColor: '#2d2d44' },
  title: { color: '#ffffff' },
  text: { color: '#dfe6e9' },
  subtext: { color: '#a0a0b0' },
  card: { backgroundColor: '#2d2d44' },
  cardIndex: { color: '#74b9ff' },
};