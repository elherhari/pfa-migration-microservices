import { useRef, useState } from "react";
import { CloudUpload } from "lucide-react";

export default function UploadDropzone({
  onSelect,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const dragCounter = useRef(0);

  const [isDragging, setIsDragging] = useState(false);

  function handleChange(event) {
    const selectedFile = event.target.files?.[0];

    if (selectedFile && !disabled) {
      onSelect(selectedFile);
    }

    event.target.value = "";
  }

  function handleDragEnter(event) {
    event.preventDefault();

    if (disabled) return;

    dragCounter.current += 1;
    setIsDragging(true);
  }

  function handleDragLeave(event) {
    event.preventDefault();

    dragCounter.current = Math.max(
      0,
      dragCounter.current - 1
    );

    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  }

  function handleDrop(event) {
    event.preventDefault();

    dragCounter.current = 0;
    setIsDragging(false);

    if (disabled) return;

    const droppedFile =
      event.dataTransfer.files?.[0];

    if (droppedFile) {
      onSelect(droppedFile);
    }
  }

  return (
    <div
      className={[
        "upload-dropzone",
        isDragging ? "upload-dropzone-active" : "",
        disabled ? "upload-dropzone-disabled" : "",
      ].join(" ")}
      onDragEnter={handleDragEnter}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="upload-dropzone-icon">
        <CloudUpload size={42} />
      </div>

      <h2>Glissez-déposez votre archive ZIP</h2>

      <p>
        ou sélectionnez un fichier sur votre ordinateur
      </p>

      <input
        ref={inputRef}
        type="file"
        accept=".zip,application/zip"
        onChange={handleChange}
        disabled={disabled}
        aria-label="Sélectionner une archive ZIP"
        hidden
      />

      <button
        type="button"
        className="upload-primary-button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        Sélectionner un fichier
      </button>

      <span className="upload-file-hint">
        Format ZIP uniquement · Maximum 100 Mo
      </span>
    </div>
  );
}