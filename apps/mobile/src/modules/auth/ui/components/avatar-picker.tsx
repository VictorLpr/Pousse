import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CHILD_AVATARS, type ChildAvatar } from '@/modules/auth/domain/entities/child';
import { AvatarIcon } from '@/modules/auth/ui/components/child-avatar';
import { avatarLabel, childInitial } from '@/modules/auth/ui/format/child';
import { SketchShape } from '@/shared/ui/components/sketch-shape';
import { colors, fonts } from '@/shared/ui/theme';

const HALO_SIZE = 56;
const ICON_SIZE = 28;

interface AvatarPickerProps {
  firstName: string;
  /** The stored code: one this app doesn't know selects nothing. */
  selected: string | null;
  onSelect(avatar: ChildAvatar | null): void;
}

/** One radio per built-in avatar, plus the initial; the chosen one is haloed. */
export function AvatarPicker({ firstName, selected, onSelect }: AvatarPickerProps) {
  const initial = childInitial(firstName);

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Avatar" style={styles.grid}>
      <AvatarOption
        label="Initiale"
        accessibilityLabel={`Avatar : l'initiale ${initial}`}
        isSelected={selected === null}
        onPress={() => onSelect(null)}
      >
        <Text style={styles.initial}>{initial}</Text>
      </AvatarOption>
      {CHILD_AVATARS.map((avatar) => (
        <AvatarOption
          key={avatar}
          label={avatarLabel(avatar)}
          accessibilityLabel={`Avatar : ${avatarLabel(avatar).toLowerCase()}`}
          isSelected={selected === avatar}
          onPress={() => onSelect(avatar)}
        >
          <AvatarIcon avatar={avatar} size={ICON_SIZE} />
        </AvatarOption>
      ))}
    </View>
  );
}

interface AvatarOptionProps {
  label: string;
  accessibilityLabel: string;
  isSelected: boolean;
  onPress(): void;
  children: ReactNode;
}

function AvatarOption({
  label,
  accessibilityLabel,
  isSelected,
  onPress,
  children,
}: AvatarOptionProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
      // react-native-web 0.21 ignores `accessibilityState`; native reads `aria-checked` too.
      aria-checked={isSelected}
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      <View style={styles.halo}>
        {isSelected ? (
          <SketchShape shape="circle" fill={colors.peach} stroke={colors.ink} strokeWidth={1.6} />
        ) : null}
        <View>{children}</View>
      </View>
      <Text style={[styles.label, isSelected && styles.selectedLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 18,
  },
  option: {
    flexBasis: '25%',
    alignItems: 'center',
    gap: 6,
  },
  pressed: {
    opacity: 0.6,
  },
  halo: {
    width: HALO_SIZE,
    height: HALO_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontFamily: fonts.heading,
    fontSize: 28,
    color: colors.ink,
  },
  label: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.inkSoft,
  },
  selectedLabel: {
    fontFamily: fonts.bodyBold,
    color: colors.ink,
  },
});
