import {
  LoaderCircle,
  X,
} from "lucide-react";

export default function UploadProgress({
  progress,
  status,
  onCancel,
}) {
  const isProcessing = status === "processing";

  return (
    <div className="upload-progress-panel">
      <div className="upload-progress-header">
        <div className="upload-progress-title">
          <LoaderCircle
            size={22}
            className="upload-spinner"
          />

          <strong role="status">
            {isProcessing
              ? "Traitement de l'archive..."
              : "Envoi du fichier..."}
          </strong>
        </div>

        {progress !== null && (
          <strong>{progress} %</strong>
        )}
      </div>

      <div
        className="upload-progress-track"
        role="progressbar"
        aria-label="Progression du transfert"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress ?? undefined}
      >
        <div
          className={[
            "upload-progress-fill",
            progress === null
              ? "upload-progress-indeterminate"
              : "",
          ].join(" ")}
          style={{
            width:
              progress === null
                ? "35%"
                : `${progress}%`,
          }}
        />
      </div>

      <p>
        {isProcessing
          ? "Le transfert est terminé. Le serveur extrait l'archive et identifie les fichiers Java."
          : "Veuillez patienter pendant le transfert de votre archive."}
      </p>

      <button
        type="button"
        className="upload-secondary-button"
        onClick={onCancel}
      >
        <X size={17} />
        Annuler la requête
      </button>
    </div>
  );
}