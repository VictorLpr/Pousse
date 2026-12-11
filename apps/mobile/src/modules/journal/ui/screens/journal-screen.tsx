import { Redirect } from 'expo-router';
import { Fragment, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { useServices } from '@/di/services-provider';
import { useActiveChild } from '@/modules/auth/ui/state/active-child-context';
import { localDayOf } from '@/modules/journal/domain/entities/journal-entry';
import {
  isCurrentWeek,
  nextWeekStart,
  previousWeekStart,
  weekStartOf,
} from '@/modules/journal/domain/entities/journal-week';
import { JournalEntryCard } from '@/modules/journal/ui/components/journal-entry-card';
import { WeekNavigator } from '@/modules/journal/ui/components/week-navigator';
import { emotionLabel } from '@/modules/journal/ui/format/emotion';
import {
  emptyWeekMessage,
  eveningCountLabel,
  weekHeading,
} from '@/modules/journal/ui/format/journal-week';
import { useEmotions } from '@/modules/journal/ui/hooks/use-emotions';
import { AppShell } from '@/shared/ui/components/app-shell';
import { Divider } from '@/shared/ui/components/divider';
import { LoadStatus } from '@/shared/ui/components/load-status';
import { ScreenContainer } from '@/shared/ui/components/screen-container';
import { ScreenHeader } from '@/shared/ui/components/screen-header';
import { useAsyncData } from '@/shared/ui/hooks/use-async-data';
import { colors, fonts } from '@/shared/ui/theme';

/** The week the parent moved to, for that child only: any other child opens on this week. */
interface ViewedWeek {
  readonly childId: string;
  readonly weekStart: string;
}

export function JournalScreen() {
  const services = useServices();
  const { activeChild, isLoading } = useActiveChild();
  const [viewed, setViewed] = useState<ViewedWeek | null>(null);
  const today = localDayOf(new Date());
  const weekStart =
    viewed && viewed.childId === activeChild?.id ? viewed.weekStart : weekStartOf(today);
  const { state, retry } = useAsyncData(
    activeChild ? `${activeChild.id}|${weekStart}` : null,
    (key) => {
      const [childId = '', day = ''] = key.split('|');
      return services.getJournalWeek.execute(childId, day);
    },
  );
  const catalog = useEmotions();

  if (isLoading) {
    return <ScreenContainer scrollable={false}>{null}</ScreenContainer>;
  }
  if (!activeChild) {
    return <Redirect href="/" />;
  }

  const week = state.status === 'ready' ? state.data : null;
  const isCurrent = isCurrentWeek(weekStart, today);
  const showWeek = (next: string) => setViewed({ childId: activeChild.id, weekStart: next });

  return (
    <AppShell route="journal">
      <ScreenHeader
        title={`Le journal de ${activeChild.firstName}`}
        subtitle={week ? eveningCountLabel(week.entries.length) : undefined}
      />

      <WeekNavigator
        heading={weekHeading(weekStart, isCurrent)}
        canGoBack={week?.hasEarlier ?? false}
        canGoForward={!isCurrent}
        onPrevious={() => showWeek(previousWeekStart(weekStart))}
        onNext={() => showWeek(nextWeekStart(weekStart))}
      />

      <LoadStatus
        status={state.status}
        loadingLabel="Chargement du journal"
        errorMessage="Impossible d'afficher le journal pour l'instant."
        onRetry={retry}
      />

      {week?.entries.map((entry, index) => (
        <Fragment key={entry.id}>
          {index > 0 && <Divider />}
          <JournalEntryCard
            entry={entry}
            emotionLabel={emotionLabel(catalog, entry.emotionCode) ?? ''}
          />
        </Fragment>
      ))}

      {week && week.entries.length === 0 && (
        <Text style={styles.emptyText}>{emptyWeekMessage(isCurrent)}</Text>
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  emptyText: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 22,
    color: colors.inkSoft,
    textAlign: 'center',
    marginTop: 24,
  },
});
