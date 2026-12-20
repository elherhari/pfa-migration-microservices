import {
  CheckCircle,
  AlertTriangle,
  FileArchive,
  FileCode,
  Layers,
  ArrowRight,
} from "lucide-react";

export default function UploadSuccess({
  result,
  onContinue,
  onReset,
}) {
  const hasJavaFiles = result.javaFileCount > 0;

  return (
    <section className="upload-success">
      <div
        className="upload-success-heading"
        role="status"
      >
        <div
          className={
            hasJavaFiles
              ? "upload-success-icon"
              : "upload-success-icon upload-warning-icon"
          }
        >
          {hasJavaFiles ? (
            <CheckCircle size={38} />
          ) : (
            <AlertTriangle size={38} />
          )}
        </div>

        <h2
          className={
            hasJavaFiles
              ? ""
              : "upload-warning-title"
          }
        >
          {hasJavaFiles
            ? "Projet importé avec succès"
            : "Archive importée, mais non exploitable"}
        </h2>

        <p>
          {hasJavaFiles
            ? "Votre archive a été traitée par le serveur."
            : "L'archive ne contient aucun fichier Java détecté."}
        </p>
      </div>

      <div className="upload-result-grid">
        <div className="upload-result-card">
          <FileArchive size={23} />

          <span>Archive importée</span>

          <strong title={result.originalFilename}>
            {result.originalFilename}
          </strong>
        </div>

        <div className="upload-result-card">
          <Layers size={23} />

          <span>Entrées de l'archive</span>

          <strong>{result.totalEntries}</strong>
        </div>

        <div className="upload-result-card">
          <FileCode size={23} />

          <span>Fichiers Java détectés</span>

          <strong>{result.javaFileCount}</strong>
        </div>
      </div>

      <div className="upload-result-id">
        <span>Identifiant du projet</span>

        <code>{result.projectId}</code>
      </div>

      {!hasJavaFiles && (
        <div
          className="upload-alert upload-alert-warning"
          role="alert"
        >
          <AlertTriangle size={21} />

          <div>
            <strong>
              Analyse statique indisponible
            </strong>

            <p>
              Veuillez importer une archive contenant
              le code source d'une application Java.
              Votre projet courant, s'il existe,
              reste inchangé.
            </p>
          </div>
        </div>
      )}

      <div className="upload-success-actions">
        <button
          type="button"
          className="upload-secondary-button"
          onClick={onReset}
        >
          Importer un autre projet
        </button>

        <button
          type="button"
          className="upload-primary-button"
          onClick={onContinue}
          disabled={!hasJavaFiles}
        >
          Continuer vers l'analyse
          <ArrowRight size={19} />
        </button>
      </div>
    </section>
  );
}