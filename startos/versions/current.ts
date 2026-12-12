import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.2.28:3',
  releaseNotes: {
    en_US:
      "New action, Model Storage: keep Strata's model files on a shared volume, such as an attached drive, instead of the server's own drive. Delete Models can then remove the old copy. Strata now needs StartOS 0.4.3. The address API Key shows for other services on this server changed to startos.internal.",
    es_ES:
      'Nueva acción, Almacenamiento de modelos: guarda los archivos de los modelos en un volumen compartido, como un disco conectado, en lugar del disco del servidor. Eliminar modelos puede borrar después la copia antigua. Strata ahora necesita StartOS 0.4.3. La dirección que Clave de API muestra para otros servicios de este servidor ahora es startos.internal.',
    de_DE:
      'Neue Aktion „Modellspeicher“: Modelldateien können auf einem gemeinsamen Volume liegen, etwa einem angeschlossenen Laufwerk, statt auf dem Laufwerk des Servers. „Modelle löschen“ kann danach die alte Kopie entfernen. Strata braucht jetzt StartOS 0.4.3. Die Adresse, die „API-Schlüssel“ für andere Dienste auf diesem Server anzeigt, lautet jetzt startos.internal.',
    pl_PL:
      'Nowa akcja „Miejsce na modele”: pliki modeli można trzymać na współdzielonym woluminie, np. na podłączonym dysku, zamiast na dysku serwera. „Usuń modele” może potem usunąć starą kopię. Strata wymaga teraz StartOS 0.4.3. Adres, który „Klucz API” pokazuje dla innych usług na tym serwerze, to teraz startos.internal.',
    fr_FR:
      'Nouvelle action, « Stockage des modèles » : gardez les fichiers des modèles sur un volume partagé, par exemple un disque connecté, plutôt que sur le disque du serveur. « Supprimer des modèles » peut ensuite effacer l’ancienne copie. Strata nécessite maintenant StartOS 0.4.3. L’adresse que « Clé d’API » affiche pour les autres services de ce serveur est désormais startos.internal.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
