import { Redirect } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { useServices } from '@/di/services-provider';
import { emotionLabel } from '@/modules/journal/ui/format/emotion';
import { useEmotions } from '@/modules/journal/ui/hooks/use-emotions';
import { photoCountLabel, photoDayOf, photoTileColor } from '@/modules/memories/ui/format/photo';
import { AppShell } from '@/shared/ui/components/app-shell';
import { LoadStatus } from '@/shared/ui/components/load-status';
import { OverlineLabel } from '@/shared/ui/components/overline-label';
import { ScreenContainer } from '@/shared/ui/components/screen-container';
import { ScreenHeader } from '@/shared/ui/components/screen-header';
import { SketchShape } from '@/shared/ui/components/sketch-shape';
import { formatMonth, formatShortDate } from '@/shared/ui/format/date';
import { capitalize } from '@/shared/ui/format/text';
import { useActiveChild } from '@/modules/auth/ui/state/active-child-context';
import { useAsyncData } from '@/shared/ui/hooks/use-async-data';
import { colors, fonts } from '@/shared/ui/theme';

export function GalleryScreen() {
  const services = useServices();
  const { activeChild, isLoading } = useActiveChild();
  const { state, retry } = useAsyncData(activeChild?.id ?? null, (childId) =>
    services.getPhotoMemories.execute(childId),
  );
  const catalog = useEmotions();

  if (isLoading) {
    return <ScreenContainer scrollable={false}>{null}</ScreenContainer>;
  }
  if (!activeChild) {
    return <Redirect href="/" />;
  }

  if (state.status !== 'ready') {
    return (
      <AppShell route="gallery">
        <ScreenHeader title={`Galerie de ${activeChild.firstName}`} />
        <LoadStatus
          status={state.status}
          loadingLabel="Chargement des photos"
          errorMessage="Impossible d'afficher les photos pour l'instant."
          onRetry={retry}
        />
      </AppShell>
    );
  }

  const photos = state.data;
  const photoCount = photos.length;
  const monthLabel = photoCount > 0 ? formatMonth(photoDayOf(photos[0].takenOn)) : null;

  return (
    <AppShell route="gallery">
      <ScreenHeader
        title={`Galerie de ${activeChild.firstName}`}
        subtitle={photoCountLabel(photoCount)}
      />

      {monthLabel && <OverlineLabel style={styles.monthLabel}>{monthLabel}</OverlineLabel>}

      <View style={styles.grid}>
        {photos.map((photo) => {
          const label = photo.emotionCode
            ? capitalize(emotionLabel(catalog, photo.emotionCode) ?? '')
            : null;
          const dateLabel = formatShortDate(photoDayOf(photo.takenOn));
          return (
            <View
              key={photo.id}
              accessible
              accessibilityLabel={
                label ? `Photo souvenir, ${label}, ${dateLabel}` : `Photo souvenir, ${dateLabel}`
              }
              style={styles.item}
            >
              <View
                style={[styles.photo, { backgroundColor: photoTileColor(photo.emotionCode) }]}
              />
              <Text style={styles.caption}>
                {label ? (
                  <>
                    <Text style={styles.captionEmotion}>{label}</Text> · {dateLabel}
                  </>
                ) : (
                  dateLabel
                )}
              </Text>
            </View>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ajouter une photo"
          accessibilityHint="Bientôt disponible"
          onPress={() =>
            Alert.alert(
              'Bientôt disponible',
              "L'ajout de photos arrive dans une prochaine version.",
            )
          }
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          <View style={[styles.photo, styles.addTile]}>
            <SketchShape
              shape="rectangle"
              radius={20}
              stroke={colors.dashedBorder}
              strokeWidth={2}
              dashed
            />
            <View>
              <Plus size={26} color={colors.moss} strokeWidth={1.8} />
            </View>
          </View>
          <Text style={[styles.caption, styles.addCaption]}>Ajouter</Text>
        </Pressable>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  monthLabel: {
    marginBottom: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 14,
    rowGap: 18,
  },
  item: {
    flexBasis: '46%',
    flexGrow: 1,
    gap: 7,
  },
  photo: {
    aspectRatio: 1,
    borderRadius: 20,
  },
  caption: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.inkSoft,
  },
  captionEmotion: {
    fontFamily: fonts.bodySemiBold,
    color: colors.ink,
  },
  addTile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  addCaption: {
    color: colors.moss,
  },
});
