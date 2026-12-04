import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from "../theme/ThemeProvider";
import { flashStories } from '../data/mockProducts';

const StoryCircles = ({ items = flashStories, onPress }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {items.map(s => {
        return (
          <TouchableOpacity
            key={s.id}
            style={styles.story}
            activeOpacity={0.85}
            onPress={() => onPress?.(s)}
          >
            <View style={[styles.ring, s.viewed && styles.ringViewed]}>
              <View style={styles.ringInner}>
                <View style={[styles.avatar, { backgroundColor: s.bg2 }]}>
                  <View style={[styles.avatarOverlay, { backgroundColor: s.bg1, opacity: 0.6 }]} />
                  <Text style={styles.emoji}>{s.emoji}</Text>
                </View>
              </View>
              <View style={[styles.chip, s.viewed && styles.chipViewed]}>
                <Text style={styles.chipText}>{s.discount}</Text>
              </View>
            </View>
            <Text style={styles.caption} numberOfLines={1}>{s.label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const getStyles = colors => StyleSheet.create({
  row: { paddingVertical: 8, paddingRight: 16, gap: 10 },
  story: { width: 76, alignItems: 'center', gap: 6 },
  ring: {
    width: 76,
    height: 76,
    borderRadius: 38,
    padding: 3,
    backgroundColor: colors.primary,
    position: 'relative',
  },
  ringViewed: { backgroundColor: '#D5D5D5' },
  ringInner: {
    flex: 1,
    borderRadius: 35,
    borderWidth: 2,
    borderColor: '#fff',
    overflow: 'hidden',
  },
  avatar: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarOverlay: { ...StyleSheet.absoluteFillObject },
  emoji: { fontSize: 32 },
  chip: {
    position: 'absolute',
    bottom: -4,
    left: '50%',
    transform: [{ translateX: -22 }],
    minWidth: 44,
    backgroundColor: colors.primary,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
  },
  chipViewed: { backgroundColor: '#888' },
  chipText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  caption: {
    fontSize: 11,
    fontWeight: '600',
    color: '#555',
    maxWidth: 76,
    textAlign: 'center',
  },
});

export default StoryCircles;
