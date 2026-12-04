import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { REFUND_SECTIONS, LEGAL_LAST_UPDATED, LEGAL_CONTROLLER } from '../config/legalPolicies';

const GuaranteePolicyScreen = ({ navigation }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Políticas de Garantía</Text>
        {/* Espacio para balancear el botón de regreso */}
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="shield-checkmark" size={60} color={colors.primary} />
        </View>
        
        <Text style={styles.mainTitle}>Política de Reembolso, Devoluciones y Garantía</Text>
        
        <Text style={styles.paragraph}>
          En <Text style={styles.bold}>Schopy</Text>, protegemos cada compra conforme a la <Text style={styles.bold}>Ley General de Protección de los Derechos del Consumidor o Usuario (Ley 358-05)</Text> de la República Dominicana.
        </Text>

        {REFUND_SECTIONS.map((sec) => (
          <View key={sec.n}>
            <Text style={styles.sectionTitle}>{sec.n}. {sec.title}</Text>
            {sec.body.map((line, i) => (
              <Text key={i} style={styles.paragraph}>
                {line}
              </Text>
            ))}
          </View>
        ))}

        <Text style={styles.sectionTitle}>5. Derechos del Consumidor y Mediación</Text>
        <Text style={styles.paragraph}>
          Reconocemos tu derecho a recibir información clara, veraz y oportuna. Si un producto no cumple lo ofertado, nuestro equipo ({LEGAL_CONTROLLER.supportEmail}) mediará para garantizar la resolución correspondiente bajo ProConsumidor. Última actualización: {LEGAL_LAST_UPDATED}.
        </Text>

        <View style={styles.footer}>
          <Text style={styles.footerText}>¡Gracias por su comprensión y por confiar en Schopy!</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = colors => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    backgroundColor: '#fff',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  container: {
    flex: 1,
    backgroundColor: '#fafafa',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  mainTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  paragraph: {
    fontSize: 14.5,
    color: '#555',
    lineHeight: 22,
    textAlign: 'justify',
  },
  bold: {
    fontWeight: '700',
    color: '#222',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    marginTop: 4,
  },
  bullet: {
    fontSize: 16,
    color: colors.primary,
    marginRight: 8,
    marginTop: -2,
  },
  listText: {
    flex: 1,
    fontSize: 14.5,
    color: '#555',
    lineHeight: 22,
  },
  footer: {
    marginTop: 35,
    padding: 20,
    backgroundColor: colors.primary + '10', // very light primary tint
    borderRadius: 12,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
    textAlign: 'center',
  }
});

export default GuaranteePolicyScreen;
