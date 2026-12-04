import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';

const ActivityCard = ({ icon, title, subtitle, onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );
};

const ActivityCards = ({ favoritesCount = 0, reviewsCount = 0, followedStoresCount = 0, onFavorites, onReviews, onFollowedStores }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <View style={styles.container}>
      <ActivityCard
        icon="heart"
        title="Mis Favoritos"
        subtitle={`${favoritesCount} artículos guardados`}
        onPress={onFavorites}
      />
      <ActivityCard
        icon="star"
        title="Mis Reseñas"
        subtitle={`${reviewsCount} productos calificados`}
        onPress={onReviews}
      />
      <ActivityCard
        icon="storefront"
        title="Tiendas Seguidas"
        subtitle={`${followedStoresCount} tiendas que sigues`}
        onPress={onFollowedStores}
      />
    </View>
  );
};

const getStyles = colors => StyleSheet.create({
  container: { gap: spacing.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.text, fontWeight: '700', fontSize: 14 },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
});

export default ActivityCards;
