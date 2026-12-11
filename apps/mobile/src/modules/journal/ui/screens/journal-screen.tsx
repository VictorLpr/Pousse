import { Redirect } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useServices } from '@/di/services-provider';
import { localDayOf } from '@/modules/journal/domain/entities/journal-entry';
import { AppShell } from '@/shared/ui/components/app-shell';
import { Divider } from '@/shared/ui/components/divider';
import { EmotionIcon } from '@/modules/journal/ui/components/emotion-icon';
import { emotionLabel } from '@/modules/journal/ui/format/emotion';
import { memoryCountLabel } from '@/modules/journal/ui/format/journal-entry';
import { useEmotions } from '@/modules/journal/ui/hooks/use-emotions';
import { LoadStatus } from '@/shared/ui/components/load-status';
import { OverlineLabel } from '@/shared/ui/components/overline-label';
import { ScreenContainer } from '@/shared/ui/components/screen-container';
import { ScreenHeader } from '@/shared/ui/components/screen-header';
import { formatFullDate } from '@/shared/ui/format/date';
import { capitalize } from '@/shared/ui/format/text';
import { useActiveChild } from '@/modules/auth/ui/state/active-child-context';
import { useAsyncData } from '@/shared/ui/hooks/use-async-data';
import { colors, fonts } from '@/shared/ui/theme';

export function JournalScreen() {
  const services = useServices();
  const { activeChild, isLoading } = useActiveChild();
  const { state, retry } = useAsyncData(activeChild?.id ?? null, (childId) =>
    services.getJournalWeek.execute(childId, localDayOf(new Date())),
  );
  const catalog = useEmotions();

  if (isLoading) {
    return <ScreenContainer scrollable={false}>{null}</ScreenContainer>;
  }
  if (!activeChild) {
    return <Redirect href="/" />;
  }

  const entries = state.status === 'ready' ? state.data.entries : [];

  return (
    <AppShell route="journal">
      <ScreenHeader
        title={`Le journal de ${activeChild.firstName}`}
        subtitle={state.status === 'ready' ? memoryCountLabel(entries.length) : undefined}
      />

      <OverlineLabel style={styles.sectionLabel}>Cette semaine</OverlineLabel>

      <LoadStatus
        status={state.status}
        loadingLabel="Chargement du journal"
        errorMessage="Impossible d'afficher le journal pour l'instant."
        onRetry={retry}
      />

      {entries.map((entry, index) => {
        const label = emotionLabel(catalog, entry.emotionCode) ?? '';
        return (
          <Fragment key={entry.id}>
            {index > 0 && <Divider />}
            <View
              accessible
              accessibilityLabel={`Souvenir du ${formatFullDate(entry.createdAt)}, ${label} : ${entry.text}`}
              style={styles.entry}
            >
              <View style={styles.entryIcon}>
                <EmotionIcon emotionCode={entry.emotionCode} size={26} />
              </View>
              <View style={styles.entryContent}>
                <View style={styles.entryHeader}>
                  <Text style={styles.emotionName}>{capitalize(label)}</Text>
                  <Text style={styles.entryDate}>{formatFullDate(entry.createdAt)}</Text>
                </View>
                <Text style={styles.entryText}>{entry.text}</Text>
              </View>
            </View>
          </Fragment>
        );
      })}

      {state.status === 'ready' && entries.length === 0 && (
        <Text style={styles.emptyText}>
          Aucun souvenir pour l'instant. Le rituel du soir remplira ce journal !
        </Text>
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    marginBottom: 6,
  },
  entry: {
    flexDirection: 'row',
    gap: 14,
    paddingVertical: 18,
  },
  entryIcon: {
    marginTop: 2,
  },
  entryContent: {
    flex: 1,
    gap: 6,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  emotionName: {
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 26,
    color: colors.ink,
  },
  entryDate: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.inkSoft,
  },
  entryText: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 22,
    color: colors.ink,
  },
  emptyText: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 22,
    color: colors.inkSoft,
    textAlign: 'center',
    marginTop: 24,
  },
});
