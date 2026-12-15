import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.2.32:0',
  releaseNotes: {
    en_US:
      "Updates Strata to 0.2.32. Qwen4-35B-A3B Compact now runs on Strata's main engine: the next start converts it once, which takes a few minutes and about 5 GB of disk space. New Compact downloads get the v3 build; a Compact you already have keeps working. Fixes Strata failing to start after Set Model picks a different model. Each model now keeps its own settings from the Web UI's Model settings card; settings saved there before this update have to be saved again.",
    es_ES:
      'Actualiza Strata a 0.2.32. Qwen4-35B-A3B Compact funciona ahora con el motor principal de Strata: el próximo inicio lo convierte una vez, lo que tarda unos minutos y ocupa unos 5 GB de disco. Las descargas nuevas de Compact reciben la versión v3; un Compact ya descargado sigue funcionando. Corrige que Strata no arrancara después de elegir otro modelo con «Establecer modelo». Cada modelo conserva ahora sus propios ajustes de la tarjeta Model settings de la interfaz web; los ajustes guardados ahí antes de esta actualización deben guardarse de nuevo.',
    de_DE:
      'Aktualisiert Strata auf 0.2.32. Qwen4-35B-A3B Compact läuft jetzt auf der Haupt-Engine von Strata: Der nächste Start wandelt es einmalig um, was einige Minuten dauert und etwa 5 GB Speicherplatz belegt. Neue Compact-Downloads erhalten Version v3; ein bereits geladenes Compact funktioniert weiter. Behebt, dass Strata nicht mehr startete, nachdem mit „Modell festlegen“ ein anderes Modell gewählt wurde. Jedes Modell behält jetzt seine eigenen Einstellungen aus der Karte „Model settings“ der Weboberfläche; dort vor diesem Update gespeicherte Einstellungen müssen erneut gespeichert werden.',
    pl_PL:
      'Aktualizuje Stratę do 0.2.32. Qwen4-35B-A3B Compact działa teraz na głównym silniku Straty: następne uruchomienie jednorazowo go konwertuje, co trwa kilka minut i zajmuje około 5 GB na dysku. Nowe pobrania Compact otrzymują wersję v3; już pobrany Compact nadal działa. Naprawia błąd, przez który Strata nie uruchamiała się po wybraniu innego modelu w akcji „Ustaw model”. Każdy model zachowuje teraz własne ustawienia z karty „Model settings” w interfejsie webowym; ustawienia zapisane tam przed tą aktualizacją trzeba zapisać ponownie.',
    fr_FR:
      'Met à jour Strata vers 0.2.32. Qwen4-35B-A3B Compact fonctionne désormais sur le moteur principal de Strata : le prochain démarrage le convertit une seule fois, ce qui prend quelques minutes et occupe environ 5 Go sur le disque. Les nouveaux téléchargements de Compact reçoivent la version v3 ; un Compact déjà téléchargé continue de fonctionner. Corrige l’échec du démarrage de Strata après le choix d’un autre modèle avec « Définir le modèle ». Chaque modèle conserve désormais ses propres réglages de la carte « Model settings » de l’interface web ; les réglages qui y ont été enregistrés avant cette mise à jour doivent être enregistrés à nouveau.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
