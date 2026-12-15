import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.2.29:1',
  releaseNotes: {
    en_US:
      "Fixes Strata failing to start after Set Model picks a different model. Each model now keeps its own settings from the Web UI's Model settings card; settings saved there before this update have to be saved again.",
    es_ES:
      'Corrige que Strata no arrancara después de elegir otro modelo con «Establecer modelo». Cada modelo conserva ahora sus propios ajustes de la tarjeta Model settings de la interfaz web; los ajustes guardados ahí antes de esta actualización deben guardarse de nuevo.',
    de_DE:
      'Behebt, dass Strata nicht mehr startete, nachdem mit „Modell festlegen“ ein anderes Modell gewählt wurde. Jedes Modell behält jetzt seine eigenen Einstellungen aus der Karte „Model settings“ der Weboberfläche; dort vor diesem Update gespeicherte Einstellungen müssen erneut gespeichert werden.',
    pl_PL:
      'Naprawia błąd, przez który Strata nie uruchamiała się po wybraniu innego modelu w akcji „Ustaw model”. Każdy model zachowuje teraz własne ustawienia z karty „Model settings” w interfejsie webowym; ustawienia zapisane tam przed tą aktualizacją trzeba zapisać ponownie.',
    fr_FR:
      'Corrige l’échec du démarrage de Strata après le choix d’un autre modèle avec « Définir le modèle ». Chaque modèle conserve désormais ses propres réglages de la carte « Model settings » de l’interface web ; les réglages qui y ont été enregistrés avant cette mise à jour doivent être enregistrés à nouveau.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
