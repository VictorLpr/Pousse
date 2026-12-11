import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useServices } from '@/di/services-provider';
import type { Child } from '@/modules/auth/domain/entities/child';
import { authErrorMessage } from '@/modules/auth/ui/format/auth-error';
import { useSession } from '@/modules/auth/ui/state/session-context';
import { AppButton } from '@/shared/ui/components/app-button';
import { Divider } from '@/shared/ui/components/divider';
import { LoadStatus } from '@/shared/ui/components/load-status';
import { ScreenContainer } from '@/shared/ui/components/screen-container';
import { ScreenHeader } from '@/shared/ui/components/screen-header';
import { useAsyncData } from '@/shared/ui/hooks/use-async-data';
import { colors, fonts } from '@/shared/ui/theme';

const EXPORTED_DATA = [
  'son profil : prénom, date de naissance, avatar et rappel du soir',
  'l’accord que vous avez donné, avec sa date et la version du texte',
  'ses soirées : la date, l’émotion et le petit mot',
  'ses défis et ses badges',
  'la liste de ses photos, avec leur nom et leur date',
];

/**
 * Opened from the preferences: `/children/<id>/export`. The confirmation
 * says what the file holds before the download: the photos themselves stay
 * on the device and are only listed.
 */
export function ExportChildDataScreen() {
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
        title="Exporter les données"
        subtitle={state.status === 'ready' ? `Les données de ${state.data.firstName}` : undefined}
      />
      <LoadStatus
        status={state.status}
        loadingLabel="Chargement du profil"
        errorMessage="Impossible d’afficher ce profil pour l’instant."
        onRetry={retry}
      />
      {state.status === 'ready' && <ExportChildDataSteps key={state.data.id} child={state.data} />}
    </ScreenContainer>
  );
}

function ExportChildDataSteps({ child }: { child: Child }) {
  const router = useRouter();
  const services = useServices();
  const [isExporting, setIsExporting] = useState(false);
  const [savedFileName, setSavedFileName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/settings'));

  const exportData = async () => {
    setIsExporting(true);
    setErrorMessage(null);
    setSavedFileName(null);
    try {
      setSavedFileName(await services.exportChildData.execute(child));
    } catch (error) {
      setErrorMessage(authErrorMessage(error, 'Export impossible pour l’instant, réessayez.'));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <Text style={styles.body}>
        Vous allez télécharger un fichier avec tout ce que Pousse garde sur {child.firstName} :
      </Text>
      <View style={styles.list}>
        {EXPORTED_DATA.map((item) => (
          <Text key={item} style={styles.body}>
            {`•  ${item}`}
          </Text>
        ))}
      </View>
      <Text style={[styles.body, styles.note]}>
        Les photos elles-mêmes restent sur ce téléphone : le fichier ne les contient pas.
      </Text>

      <Divider variant="stitched" spacing={26} />

      {savedFileName ? (
        <Text accessibilityRole="alert" style={styles.body}>
          C’est prêt : le fichier <Text style={styles.fileName}>{savedFileName}</Text> est dans vos
          téléchargements.
        </Text>
      ) : null}
      {errorMessage ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {errorMessage}
        </Text>
      ) : null}

      <View style={styles.actions}>
        <AppButton
          label={isExporting ? 'Préparation du fichier…' : 'Télécharger le fichier'}
          accessibilityHint={`Télécharge les données de ${child.firstName} au format JSON`}
          disabled={isExporting}
          onPress={exportData}
        />
        <AppButton label={savedFileName ? 'Terminé' : 'Annuler'} variant="cream" onPress={leave} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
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
  note: {
    marginTop: 14,
    color: colors.inkSoft,
  },
  fileName: {
    fontFamily: fonts.bodySemiBold,
  },
  error: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.error,
  },
  actions: {
    marginTop: 22,
    gap: 12,
  },
});
