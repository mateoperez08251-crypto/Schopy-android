import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from "../theme/ThemeProvider";

const SectionHeader = React.memo(({ title, subtitle, onSeeAll }) => {
  const {
    colors: colors
  } = useTheme();

  const styles = getStyles(colors);

  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{title}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {onSeeAll && (
        <TouchableOpacity onPress={onSeeAll} hitSlop={8}>
          <Text style={styles.link}>Ver todo</Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

const getStyles = colors => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.text, fontWeight: '700', fontSize: 17 },
  subtitle: { color: colors.textMuted, fontSize: 11, fontWeight: '500', marginTop: 2 },
  link: { color: colors.textMuted, fontSize: 13 },
});

export default SectionHeader;
