import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SketchShape } from '@/shared/ui/components/sketch-shape';
import { colors, fonts } from '@/shared/ui/theme';

interface AvatarProps {
  initial: string;
  /** Drawn instead of the initial, e.g. a built-in avatar. */
  icon?: ReactNode;
  /** Read by screen readers; defaults to the initial. */
  label?: string;
  size?: number;
  backgroundColor?: string;
}

export function Avatar({
  initial,
  icon,
  label = `Avatar de l'enfant, initiale ${initial}`,
  size = 52,
  backgroundColor = colors.peach,
}: AvatarProps) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[styles.circle, { width: size, height: size }]}
    >
      <SketchShape shape="circle" fill={backgroundColor} stroke={colors.ink} strokeWidth={1.6} />
      {icon ? (
        // Its own view keeps an SVG icon above the sketched circle.
        <View>{icon}</View>
      ) : (
        <Text style={[styles.initial, { fontSize: size * 0.52 }]}>{initial}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontFamily: fonts.heading,
    color: colors.ink,
  },
});
