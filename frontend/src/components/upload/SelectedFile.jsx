import {
  FileArchive,
  X,
  CheckCircle,
} from "lucide-react";

function formatFileSize(bytes) {
  if (bytes < 1024) {
    return `${bytes} octets`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} Ko`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export default function SelectedFile({
  file,
  onRemove,
  disabled = false,
}) {
  if (!file) return null;

  return (
    <div className="selected-file">
      <div className="selected-file-icon">
        <FileArchive size={28} />
      </div>

      <div className="selected-file-details">
        <strong title={file.name}>
          {file.name}
        </strong>

        <span>{formatFileSize(file.size)}</span>
      </div>

      <div className="selected-file-valid">
        <CheckCircle size={17} />
        <span>Extension et taille conformes</span>
      </div>

      <button
        type="button"
        className="upload-remove-button"
        onClick={onRemove}
        disabled={disabled}
        aria-label="Retirer le fichier sélectionné"
        title="Retirer le fichier"
      >
        <X size={20} />
      </button>
    </div>
  );
}