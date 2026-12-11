import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { BookOpen, Menu, Trophy } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { localDayOf } from '@/modules/journal/domain/entities/journal-entry';
import { useServices } from '@/di/services-provider';
import { AppShell, useInShell } from '@/shared/ui/components/app-shell';
import { RITUAL_STEP_COUNT } from '@/modules/journal/ui/components/ritual-step-layout';
import { Avatar } from '@/shared/ui/components/avatar';
import { Divider } from '@/shared/ui/components/divider';
import { ScreenContainer } from '@/shared/ui/components/screen-container';
import { StreakBadge } from '@/modules/journal/ui/components/streak-badge';
import { childInitial } from '@/modules/auth/ui/format/child';
import {
  ritualDurationLabel,
  ritualDurationSpokenLabel,
} from '@/modules/journal/ui/format/ritual-duration';
import { streakLabel } from '@/modules/journal/ui/format/streak';
import { useActiveChild } from '@/modules/auth/ui/state/active-child-context';
import { useEveningStreak } from '@/modules/journal/ui/hooks/use-evening-streak';
import { useRitualDraft } from '@/modules/journal/ui/state/ritual-draft-context';
import { colors, fonts } from '@/shared/ui/theme';

export function HomeScreen() {
  const router = useRouter();
  const services = useServices();
  const { activeChild, isLoading } = useActiveChild();
  const { resetDraft } = useRitualDraft();
  const [doneTonight, setDoneTonight] = useState(false);
  const streak = streakLabel(useEveningStreak(activeChild?.id));

  useFocusEffect(
    useCallback(() => {
      if (!activeChild) {
        return;
      }
      const today = localDayOf(new Date());
      services.getJournalWeek
        .execute(activeChild.id, today)
        .then((week) => setDoneTonight(week.entries.some((entry) => entry.date === today)))
        // Unknown status: keep the ritual open, the recap explains if tonight's entry exists.
        .catch(() => setDoneTonight(false));
    }, [services, activeChild]),
  );

  if (isLoading) {
    return <ScreenContainer scrollable={false}>{null}</ScreenContainer>;
  }
  if (!activeChild) {
    return <Redirect href="/" />;
  }

  const startRitual = () => {
    resetDraft();
    router.push('/ritual/emotion');
  };

  return (
    <AppShell route="home">
      <HomeTopBar />

      <View style={styles.childZone}>
        <Avatar initial={childInitial(activeChild.firstName)} size={140} />
        <Text style={styles.childName}>{activeChild.firstName}</Text>
        {streak && <StreakBadge label={streak} />}
      </View>

      <Divider variant="sprout" spacing={28} />

      {doneTonight ? (
        <View
          accessible
          accessibilityLabel="Notre moment du soir est gardé. On se retrouve demain soir."
          style={styles.ritualDone}
        >
          <Text style={styles.ritualDoneTitle}>Moment du soir gardé</Text>
          <Text style={styles.ritualDoneSubtitle}>On se retrouve demain soir.</Text>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Commencer notre moment du soir, ${RITUAL_STEP_COUNT} étapes, ${ritualDurationSpokenLabel()}`}
          onPress={startRitual}
          style={({ pressed }) => [styles.ritualCta, pressed && styles.pressed]}
        >
          <Text style={styles.ritualTitle}>Notre moment du soir</Text>
          <Text style={styles.ritualSubtitle}>
            {RITUAL_STEP_COUNT} étapes · {ritualDurationLabel()}
          </Text>
        </Pressable>
      )}

      <View style={styles.shortcuts}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ouvrir le journal de ${activeChild.firstName}`}
          onPress={() => router.push('/journal')}
          style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
        >
          <BookOpen size={26} color={colors.ink} strokeWidth={1.9} />
          <Text style={styles.shortcutLabel}>Journal</Text>
        </Pressable>
        <View style={styles.shortcutSeparator} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ouvrir les défis de ${activeChild.firstName}`}
          onPress={() => router.push('/challenges')}
          style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
        >
          <Trophy size={26} color={colors.ink} strokeWidth={1.9} />
          <Text style={styles.shortcutLabel}>Défis</Text>
        </Pressable>
      </View>
    </AppShell>
  );
}

/** Title + settings access; the menu disappears when the sidebar is shown. */
function HomeTopBar() {
  const router = useRouter();
  const inShell = useInShell();

  return (
    <View style={styles.topBar}>
      <Text accessibilityRole="header" style={styles.title}>
        C'est l'heure de Pousse
      </Text>
      {!inShell && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ouvrir les préférences"
          onPress={() => router.push('/settings')}
          style={({ pressed }) => pressed && styles.pressed}
          hitSlop={12}
        >
          <Menu size={24} color={colors.ink} strokeWidth={2} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 34,
    lineHeight: 36,
    color: colors.ink,
    maxWidth: 220,
  },
  pressed: {
    opacity: 0.6,
  },
  childZone: {
    alignItems: 'center',
    gap: 12,
  },
  childName: {
    fontFamily: fonts.heading,
    fontSize: 40,
    lineHeight: 42,
    color: colors.ink,
  },
  ritualCta: {
    backgroundColor: colors.coral,
    borderRadius: 24,
    paddingVertical: 20,
    alignItems: 'center',
    gap: 4,
  },
  ritualTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 18,
    color: colors.ink,
  },
  ritualSubtitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    color: colors.ink,
    opacity: 0.82,
  },
  ritualDone: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 12,
  },
  ritualDoneTitle: {
    fontFamily: fonts.heading,
    fontSize: 30,
    lineHeight: 32,
    color: colors.ink,
  },
  ritualDoneSubtitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.inkSoft,
  },
  shortcuts: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 26,
  },
  shortcut: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  shortcutSeparator: {
    width: 1,
    height: 44,
    backgroundColor: colors.border,
  },
  shortcutLabel: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.ink,
  },
});
