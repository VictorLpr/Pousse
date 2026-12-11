import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/shared/ui/theme';

interface WeekNavigatorProps {
  heading: string;
  canGoBack: boolean;
  canGoForward: boolean;
  onPrevious(): void;
  onNext(): void;
}

/** The week's heading between the arrows to the previous and the next week. */
export function WeekNavigator({
  heading,
  canGoBack,
  canGoForward,
  onPrevious,
  onNext,
}: WeekNavigatorProps) {
  return (
    <View style={styles.row}>
      <ArrowButton label="Semaine précédente" enabled={canGoBack} onPress={onPrevious}>
        <ChevronLeft
          size={22}
          color={canGoBack ? colors.ink : colors.dashedBorder}
          strokeWidth={2}
        />
      </ArrowButton>
      <Text accessibilityRole="header" style={styles.heading}>
        {heading}
      </Text>
      <ArrowButton label="Semaine suivante" enabled={canGoForward} onPress={onNext}>
        <ChevronRight
          size={22}
          color={canGoForward ? colors.ink : colors.dashedBorder}
          strokeWidth={2}
        />
      </ArrowButton>
    </View>
  );
}

interface ArrowButtonProps {
  label: string;
  enabled: boolean;
  onPress(): void;
  children: ReactNode;
}

function ArrowButton({ label, enabled, onPress, children }: ArrowButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={onPress}
      hitSlop={12}
      style={({ pressed }) => [styles.arrow, pressed && enabled && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  heading: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.overline,
  },
  arrow: {
    padding: 6,
  },
  pressed: {
    opacity: 0.6,
  },
});
