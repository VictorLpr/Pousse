import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useServices } from '@/di/services-provider';
import { confirmsFirstName, type Child } from '@/modules/auth/domain/entities/child';
import { authErrorMessage } from '@/modules/auth/ui/format/auth-error';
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

const ERASED_DATA = [
  'ses soirées et les mots de son journal',
  'ses photos, sur ce téléphone aussi',
  'ses défis et ses trophées',
  "l'accord que vous avez donné à la création de son profil",
];

/**
 * Opened from the preferences: `/children/<id>/delete`. Two confirmations in
 * the app itself (`Alert.alert` does nothing on the web): the warning, then
 * the child's first name typed by the parent.
 */
export function DeleteChildProfileScreen() {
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
        title="Supprimer le profil"
        subtitle={state.status === 'ready' ? `Le profil de ${state.data.firstName}` : undefined}
      />
      <LoadStatus
        status={state.status}
        loadingLabel="Chargement du profil"
        errorMessage="Impossible d’afficher ce profil pour l’instant."
        onRetry={retry}
      />
      {state.status === 'ready' && (
        <DeleteChildProfileSteps key={state.data.id} parentId={account.id} child={state.data} />
      )}
    </ScreenContainer>
  );
}

interface DeleteChildProfileStepsProps {
  parentId: string;
  child: Child;
}

function DeleteChildProfileSteps({ parentId, child }: DeleteChildProfileStepsProps) {
  const router = useRouter();
  const services = useServices();
  const { activeChild, replaceActiveChild } = useActiveChild();
  const [step, setStep] = useState<'warning' | 'first-name'>('warning');
  const [typedName, setTypedName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const cancel = () => (router.canGoBack() ? router.back() : router.replace('/settings'));

  const deleteProfile = async () => {
    setIsDeleting(true);
    setErrorMessage(null);
    let next: Child | null;
    try {
      next = await services.deleteChildProfile.execute(parentId, child.id);
    } catch (error) {
      setErrorMessage(authErrorMessage(error, 'Suppression impossible, réessayez.'));
      setIsDeleting(false);
      return;
    }
    // Leave first: the screens behind would redirect on their own once the
    // active child changes.
    router.dismissAll();
    if (activeChild?.id === child.id) {
      router.replace(next ? '/home' : '/household');
      replaceActiveChild(next);
    } else {
      router.replace('/household');
    }
  };

  if (step === 'warning') {
    return (
      <>
        <View style={styles.warning}>
          <Text style={styles.warningTitle}>Cette suppression est irréversible.</Text>
          <Text style={styles.body}>
            Tout ce qui concerne {child.firstName} sera effacé, sans retour possible :
          </Text>
        </View>
        <View style={styles.list}>
          {ERASED_DATA.map((item) => (
            <Text key={item} style={styles.body}>
              {`•  ${item}`}
            </Text>
          ))}
        </View>
        <Divider variant="stitched" spacing={26} />
        <View style={styles.actions}>
          <AppButton
            label="Continuer"
            accessibilityHint="Il faudra encore écrire le prénom pour confirmer"
            onPress={() => setStep('first-name')}
          />
          <AppButton label="Annuler" variant="cream" onPress={cancel} />
        </View>
      </>
    );
  }

  const canDelete = confirmsFirstName(child, typedName) && !isDeleting;

  return (
    <>
      <Text style={styles.body}>
        Pour confirmer, écrivez le prénom de votre enfant :{' '}
        <Text style={styles.firstName}>{child.firstName}</Text>
      </Text>
      <OverlineLabel style={styles.fieldLabel}>Prénom</OverlineLabel>
      <AppTextInput
        accessibilityLabel={`Écrire le prénom ${child.firstName} pour confirmer`}
        value={typedName}
        onChangeText={setTypedName}
        autoCapitalize="words"
        autoCorrect={false}
        style={styles.inputText}
      />

      {errorMessage ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {errorMessage}
        </Text>
      ) : null}

      <View style={styles.actions}>
        <AppButton
          label="Supprimer définitivement"
          accessibilityHint={`Efface le profil de ${child.firstName} et tout ce qui le concerne`}
          disabled={!canDelete}
          onPress={deleteProfile}
        />
        <AppButton label="Annuler" variant="cream" onPress={cancel} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  warning: {
    borderLeftWidth: 3,
    borderLeftColor: colors.coral,
    paddingLeft: 14,
    gap: 8,
  },
  warningTitle: {
    fontFamily: fonts.heading,
    fontSize: 26,
    lineHeight: 30,
    color: colors.ink,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  list: {
    marginTop: 14,
    paddingLeft: 17,
    gap: 6,
  },
  firstName: {
    fontFamily: fonts.bodySemiBold,
  },
  fieldLabel: {
    marginTop: 22,
    marginBottom: 6,
  },
  inputText: {
    fontSize: 18,
  },
  error: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.error,
    marginTop: 18,
  },
  actions: {
    marginTop: 34,
    gap: 14,
  },
});
