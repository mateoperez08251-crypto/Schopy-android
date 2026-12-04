import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { exploreCategories } from '../data/mockProducts';
import { useTheme } from "../theme/ThemeProvider";
import { spacing, radius } from '../theme/spacing';

const SIDEBAR_WIDTH = 100;

const CategorySidebar = ({ active, onChange }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <View style={styles.wrap}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {exploreCategories.map((c) => {
          const isActive = c.id === active;
          return (
            <TouchableOpacity
              key={c.id}
              activeOpacity={0.85}
              onPress={() => onChange(c.id)}
              style={[styles.item, isActive && styles.itemActive]}
            >
              {isActive && <View style={styles.activeBar} />}
              <View style={[styles.iconBox, isActive && styles.iconBoxActive]}>
                <Ionicons
                  name={c.icon}
                  size={17}
                  color={isActive ? '#fff' : colors.textMuted}
                />
              </View>
              <Text
                style={[styles.label, isActive && styles.labelActive]}
                numberOfLines={2}
              >
                {c.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const getStyles = colors => StyleSheet.create({
  wrap: {
    width: SIDEBAR_WIDTH,
    backgroundColor: colors.surfaceElevated,
    borderRightWidth: 1,
    borderRightColor: colors.borderLight,
  },
  content: { paddingVertical: 10 },
  item: {
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  itemActive: { backgroundColor: colors.primaryTint },
  activeBar: {
    position: 'absolute',
    left: 0,
    top: 10,
    bottom: 10,
    width: 3,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: colors.primary,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  label: {
    fontSize: 10.5,
    color: colors.textMuted,
    fontWeight: '500',
    textAlign: 'center',
    letterSpacing: -0.1,
  },
  labelActive: { color: colors.primary, fontWeight: '700' },
});

export default CategorySidebar;
