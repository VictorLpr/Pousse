import { Image as ImageIcon, ImageOff } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import type { JournalEntry } from '@/modules/journal/domain/entities/journal-entry';
import { EmotionIcon } from '@/modules/journal/ui/components/emotion-icon';
import { entryPhotoDescription, isPhotoOnDevice } from '@/modules/journal/ui/format/photo';
import { dateOfDay, formatFullDate } from '@/shared/ui/format/date';
import { capitalize } from '@/shared/ui/format/text';
import { colors, fonts } from '@/shared/ui/theme';

interface JournalEntryCardProps {
  entry: JournalEntry;
  /** The emotion's French label from the catalog, empty while it loads. */
  emotionLabel: string;
}

/** One evening of the journal: its emotion, its proud moment, its day and its photo. */
export function JournalEntryCard({ entry, emotionLabel }: JournalEntryCardProps) {
  // The entry's own day, not `createdAt`: a ritual kept after midnight belongs to the evening before.
  const dateLabel = formatFullDate(dateOfDay(entry.date));
  const photoDescription = entryPhotoDescription(entry.photo);
  const accessibilityLabel = [`Souvenir du ${dateLabel}`, emotionLabel, photoDescription]
    .filter(Boolean)
    .join(', ')
    .concat(` : ${entry.text}`);

  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.entry}>
      <View style={styles.icon}>
        <EmotionIcon emotionCode={entry.emotionCode} size={26} />
      </View>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.emotionName}>{capitalize(emotionLabel)}</Text>
          <Text style={styles.date}>{dateLabel}</Text>
        </View>
        <Text style={styles.text}>{entry.text}</Text>
        {entry.photo &&
          (isPhotoOnDevice(entry.photo) ? (
            <View style={styles.thumbnail}>
              <ImageIcon size={26} color={colors.overline} strokeWidth={1.8} />
            </View>
          ) : (
            <View style={styles.missingPhoto}>
              <ImageOff size={16} color={colors.inkSoft} strokeWidth={1.8} />
              <Text style={styles.missingPhotoText}>Photo restée sur un autre appareil</Text>
            </View>
          ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  entry: {
    flexDirection: 'row',
    gap: 14,
    paddingVertical: 18,
  },
  icon: {
    marginTop: 2,
  },
  content: {
    flex: 1,
    gap: 6,
  },
  header: {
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
  date: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.inkSoft,
  },
  text: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 22,
    color: colors.ink,
  },
  thumbnail: {
    width: 96,
    aspectRatio: 1,
    marginTop: 6,
    borderRadius: 16,
    backgroundColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missingPhoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  missingPhotoText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.inkSoft,
  },
});
