import { Redirect, useRouter } from 'expo-router';
import {
  Bell,
  CircleQuestionMark,
  Download,
  Image as ImageIcon,
  Lock,
  LogOut,
  Pencil,
  Trash2,
  Users,
} from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { useServices } from '@/di/services-provider';
import { AppShell } from '@/shared/ui/components/app-shell';
import { Divider } from '@/shared/ui/components/divider';
import { ScreenContainer } from '@/shared/ui/components/screen-container';
import { ScreenHeader } from '@/shared/ui/components/screen-header';
import { SettingsRow } from '@/shared/ui/components/settings-row';
import { ChildAvatar } from '@/modules/auth/ui/components/child-avatar';
import { ageRangeWithYears, reminderLabel } from '@/modules/auth/ui/format/child';
import { useActiveChild } from '@/modules/auth/ui/state/active-child-context';
import { useSession } from '@/modules/auth/ui/state/session-context';
import { useRitualDraft } from '@/modules/journal/ui/state/ritual-draft-context';
import { colors, fonts } from '@/shared/ui/theme';

function showComingSoon() {
  Alert.alert('Bientôt disponible', 'Cette section arrive dans une prochaine version.');
}

export function SettingsScreen() {
  const router = useRouter();
  const services = useServices();
  const { activeChild, adoptChild, clearActiveChild, isLoading } = useActiveChild();
  const { signOut } = useSession();
  const { resetDraft } = useRitualDraft();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (isLoading) {
    return <ScreenContainer scrollable={false}>{null}</ScreenContainer>;
  }
  if (!activeChild) {
    return <Redirect href="/" />;
  }

  const toggleReminder = async (enabled: boolean) => {
    setErrorMessage(null);
    try {
      adoptChild(await services.setEveningReminder.execute(activeChild.id, enabled));
    } catch {
      setErrorMessage('Impossible de changer le rappel, réessayez.');
    }
  };

  const logOut = async () => {
    setErrorMessage(null);
    try {
      await signOut();
    } catch {
      setErrorMessage('Impossible de se déconnecter, réessayez.');
      return;
    }
    clearActiveChild();
    resetDraft();
    router.dismissAll();
  };

  return (
    <AppShell route="settings">
      <ScreenHeader title="Préférences" />

      <View style={styles.profileRow}>
        <ChildAvatar child={activeChild} size={56} />
        <View style={styles.profileTexts}>
          <Text style={styles.profileName}>{activeChild.firstName}</Text>
          <Text style={styles.profileAge}>{ageRangeWithYears(activeChild.ageRange)}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Changer d'enfant"
          onPress={() => router.push('/household')}
          style={({ pressed }) => [styles.switchLink, pressed && styles.pressed]}
          hitSlop={8}
        >
          <Users size={16} color={colors.inkSoft} strokeWidth={1.9} />
          <Text style={styles.switchLinkLabel}>Changer</Text>
        </Pressable>
      </View>

      <Divider variant="sprout" spacing={24} />

      <SettingsRow
        icon={<Pencil size={20} color={colors.ink} strokeWidth={1.9} />}
        title="Modifier le profil"
        subtitle="Prénom, date de naissance, avatar"
        accessibilityLabel={`Modifier le profil de ${activeChild.firstName}`}
        accessibilityHint="Prénom, date de naissance, avatar"
        onPress={() => router.push(`/children/${activeChild.id}/edit`)}
      />
      <Divider />
      <SettingsRow
        icon={<Bell size={20} color={colors.ink} strokeWidth={1.9} />}
        title="Rappel du soir"
        subtitle={reminderLabel(activeChild)}
        trailing={
          <Switch
            accessibilityLabel="Activer le rappel du soir"
            value={activeChild.reminder.enabled}
            onValueChange={toggleReminder}
            trackColor={{ false: colors.border, true: colors.coral }}
            thumbColor={colors.surface}
          />
        }
      />
      {errorMessage ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {errorMessage}
        </Text>
      ) : null}
      <Divider />
      <SettingsRow
        icon={<ImageIcon size={20} color={colors.ink} strokeWidth={1.9} />}
        title="Galerie des souvenirs"
        onPress={() => router.push('/gallery')}
      />
      <Divider />
      <SettingsRow
        icon={<Lock size={20} color={colors.ink} strokeWidth={1.9} />}
        title="Confidentialité"
        onPress={() => router.push('/privacy')}
      />
      <Divider />
      <SettingsRow
        icon={<CircleQuestionMark size={20} color={colors.ink} strokeWidth={1.9} />}
        title="Aide & contact"
        accessibilityHint="Bientôt disponible"
        onPress={showComingSoon}
      />
      <Divider />
      <SettingsRow
        icon={<Download size={20} color={colors.ink} strokeWidth={1.9} />}
        title={`Exporter les données de ${activeChild.firstName}`}
        subtitle="Un fichier avec tout ce que Pousse garde"
        accessibilityLabel={`Exporter les données de ${activeChild.firstName}`}
        accessibilityHint="Dit ce que contient le fichier avant de le télécharger"
        onPress={() => router.push(`/children/${activeChild.id}/export`)}
      />
      <Divider />
      <SettingsRow
        icon={<Trash2 size={20} color={colors.ink} strokeWidth={1.9} />}
        title="Supprimer le profil"
        subtitle="Efface toutes ses données"
        accessibilityLabel={`Supprimer le profil de ${activeChild.firstName}`}
        accessibilityHint="Demande deux confirmations avant d'effacer"
        onPress={() => router.push(`/children/${activeChild.id}/delete`)}
      />
      <Divider />
      <SettingsRow
        icon={<LogOut size={20} color={colors.ink} strokeWidth={1.9} />}
        title="Se déconnecter"
        accessibilityHint="Revient à l'écran de bienvenue"
        onPress={logOut}
      />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileTexts: {
    flex: 1,
  },
  profileName: {
    fontFamily: fonts.heading,
    fontSize: 26,
    lineHeight: 28,
    color: colors.ink,
  },
  profileAge: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.inkSoft,
  },
  switchLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pressed: {
    opacity: 0.6,
  },
  switchLinkLabel: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.inkSoft,
    textDecorationLine: 'underline',
  },
  error: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.error,
  },
});
