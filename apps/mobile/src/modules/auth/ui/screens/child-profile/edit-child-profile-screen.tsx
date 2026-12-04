import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useServices } from '@/di/services-provider';
import { MAX_FIRST_NAME_LENGTH, type Child } from '@/modules/auth/domain/entities/child';
import { AvatarPicker } from '@/modules/auth/ui/components/avatar-picker';
import { ChildAvatar } from '@/modules/auth/ui/components/child-avatar';
import { authErrorMessage, CHILD_AGE_HINT } from '@/modules/auth/ui/format/auth-error';
import { birthDateFromParts, birthDateParts } from '@/modules/auth/ui/format/child';
import { useActiveChild } from '@/modules/auth/ui/state/active-child-context';
import { useSession } from '@/modules/auth/ui/state/session-context';
import { AppButton } from '@/shared/ui/components/app-button';
import { AppTextInput } from '@/shared/ui/components/app-text-input';
import { Divider } from '@/shared/ui/components/divider';
import { LoadStatus } from '@/shared/ui/components/load-status';
import { OverlineLabel } from '@/shared/ui/components/overline-label';
import { ScreenContainer } from '@/shared/ui/components/screen-container';
import { ScreenHeader } from '@/shared/ui/components/screen-header';
import { useAsyncData } from '@/shared/ui/hooks/use-async-data';
import { colors, fonts } from '@/shared/ui/theme';

/** Opened from the preferences and from the household list: `/children/<id>/edit`. */
export function EditChildProfileScreen() {
  const services = useServices();
  const { account } = useSession();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, retry } = useAsyncData(account && id ? id : null, (childId) =>
    services.getChild.execute(childId),
  );

  if (!account) {
    return <Redirect href="/" />;
  }

  return (
    <ScreenContainer>
      <ScreenHeader
        title="Modifier le profil"
        subtitle={state.status === 'ready' ? `Le profil de ${state.data.firstName}` : undefined}
      />
      <LoadStatus
        status={state.status}
        loadingLabel="Chargement du profil"
        errorMessage="Impossible d’afficher ce profil pour l’instant."
        onRetry={retry}
      />
      {state.status === 'ready' && <EditChildProfileForm key={state.data.id} child={state.data} />}
    </ScreenContainer>
  );
}

interface EditChildProfileFormProps {
  child: Child;
}

/** Starts from the profile as loaded; what the parent types stays until saved. */
function EditChildProfileForm({ child }: EditChildProfileFormProps) {
  const router = useRouter();
  const services = useServices();
  const { activeChild, adoptChild } = useActiveChild();
  const birth = birthDateParts(child.birthDate);

  const [firstName, setFirstName] = useState(child.firstName);
  const [birthDay, setBirthDay] = useState(birth.day);
  const [birthMonth, setBirthMonth] = useState(birth.month);
  const [birthYear, setBirthYear] = useState(birth.year);
  const [avatar, setAvatar] = useState(child.avatar);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const isFilled = [birthDay, birthMonth, birthYear].every((value) => value.trim().length > 0);
  const canSubmit = isFilled && !isSaving;

  const saveProfile = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    try {
      const updated = await services.updateChildProfile.execute(child, {
        firstName,
        birthDate: birthDateFromParts(birthDay, birthMonth, birthYear),
        avatar,
      });
      if (activeChild?.id === updated.id) {
        adoptChild(updated);
      }
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/household');
      }
    } catch (error) {
      setErrorMessage(authErrorMessage(error, 'Enregistrement impossible, réessayez.'));
      setIsSaving(false);
    }
  };

  return (
    <>
      <View style={styles.avatarZone}>
        <ChildAvatar child={{ firstName, avatar }} size={96} />
      </View>

      <OverlineLabel style={styles.fieldLabel}>Prénom</OverlineLabel>
      <AppTextInput
        accessibilityLabel="Prénom de l'enfant"
        value={firstName}
        onChangeText={setFirstName}
        autoCapitalize="words"
        maxLength={MAX_FIRST_NAME_LENGTH}
        style={styles.inputText}
        spacing={26}
      />

      <OverlineLabel style={styles.fieldLabel}>Date de naissance</OverlineLabel>
      <View style={styles.birthDateRow}>
        <View style={styles.dayOrMonth}>
          <AppTextInput
            accessibilityLabel="Jour de naissance"
            value={birthDay}
            onChangeText={setBirthDay}
            placeholder="JJ"
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={2}
            style={styles.inputText}
          />
        </View>
        <View style={styles.dayOrMonth}>
          <AppTextInput
            accessibilityLabel="Mois de naissance"
            value={birthMonth}
            onChangeText={setBirthMonth}
            placeholder="MM"
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={2}
            style={styles.inputText}
          />
        </View>
        <View style={styles.year}>
          <AppTextInput
            accessibilityLabel="Année de naissance"
            value={birthYear}
            onChangeText={setBirthYear}
            placeholder="AAAA"
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={4}
            style={styles.inputText}
          />
        </View>
      </View>
      <Text style={styles.hint}>{CHILD_AGE_HINT}</Text>

      <Divider variant="stitched" spacing={26} />

      <OverlineLabel style={styles.fieldLabel}>Avatar</OverlineLabel>
      <AvatarPicker firstName={firstName} selected={avatar} onSelect={setAvatar} />

      {errorMessage ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {errorMessage}
        </Text>
      ) : null}

      <View style={styles.submit}>
        <AppButton label="Enregistrer" disabled={!canSubmit} onPress={saveProfile} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  avatarZone: {
    alignItems: 'center',
    marginBottom: 30,
  },
  fieldLabel: {
    marginBottom: 6,
  },
  inputText: {
    fontSize: 18,
  },
  birthDateRow: {
    flexDirection: 'row',
    gap: 16,
  },
  dayOrMonth: {
    flex: 1,
  },
  year: {
    flex: 2,
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.inkSoft,
    marginTop: 6,
  },
  error: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.error,
    marginTop: 18,
  },
  submit: {
    marginTop: 34,
  },
});
