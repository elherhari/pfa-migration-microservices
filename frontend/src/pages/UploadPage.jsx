import {
  Upload,
  Info,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import useProject from "../hooks/useProject";
import useUpload from "../hooks/useUpload";

import { buildProjectPath } from "../utils/projectRoutes";

import UploadDropzone from "../components/upload/UploadDropzone";
import SelectedFile from "../components/upload/SelectedFile";
import UploadProgress from "../components/upload/UploadProgress";
import UploadSuccess from "../components/upload/UploadSuccess";

import "../styles/upload.css";

export default function UploadPage() {
  const navigate = useNavigate();

  const {
    projectId,
    hasProject,
    setCurrentProject,
  } = useProject();

  const {
    file,
    status,
    progress,
    error,
    result,
    isBusy,
    selectFile,
    removeFile,
    startUpload,
    cancelUpload,
  } = useUpload();

  async function handleUpload() {
  const uploadedProject = await startUpload();

  if (
    uploadedProject &&
    uploadedProject.javaFileCount > 0
  ) {
    setCurrentProject(uploadedProject.projectId);
  }
}

  function handleContinue() {
    if (!result || result.javaFileCount === 0) {
      return;
    }

    navigate(
      buildProjectPath(result.projectId, "analysis")
    );
  }

  return (
    <div className="workspace-page upload-page">
      <section className="page-heading">
        <div className="page-eyebrow">
          ÉTAPE 1 — IMPORTATION
        </div>

        <h1>Importer un projet</h1>

        <p>
          Importez votre application monolithique Java
          au format ZIP.
        </p>
      </section>

      <section className="upload-main-panel">
        {status === "success" && result ? (
          <UploadSuccess
            result={result}
            onContinue={handleContinue}
            onReset={removeFile}
          />
        ) : (
          <>
            <UploadDropzone
              onSelect={selectFile}
              disabled={isBusy}
            />

            <SelectedFile
              file={file}
              onRemove={removeFile}
              disabled={isBusy}
            />

            {error && (
              <div
                className="upload-alert upload-alert-error"
                role="alert"
              >
                <AlertCircle size={21} />

                <div>
                  <strong>Importation impossible</strong>
                  <p>{error.message}</p>
                </div>
              </div>
            )}

            {status === "cancelled" && (
              <div
                className="upload-alert upload-alert-warning"
                role="status"
              >
                <Info size={21} />

                <div>
                  <strong>Requête annulée</strong>

                  <p>
                    Vous pouvez relancer l'importation.
                    Le serveur peut toutefois avoir déjà
                    commencé le traitement.
                  </p>
                </div>
              </div>
            )}

            {isBusy ? (
              <UploadProgress
                progress={progress}
                status={status}
                onCancel={cancelUpload}
              />
            ) : (
              <button
                type="button"
                className="upload-primary-button upload-submit-button"
                disabled={!file}
                onClick={handleUpload}
              >
                <Upload size={20} />
                Importer le projet
              </button>
            )}
          </>
        )}
      </section>

      <section className="upload-information">
        <div className="upload-information-icon">
          <ShieldCheck size={25} />
        </div>

        <div>
          <h3>Préparation et sécurité du projet</h3>

          <p>
            L'archive est extraite par le backend
            Spring Boot. Les fichiers Java sont
            identifiés avant l'analyse statique.
          </p>

          <p>
            Importez uniquement le code source
            nécessaire, sans mots de passe,
            secrets ou données confidentielles.
          </p>
        </div>
      </section>

      {hasProject &&
        !isBusy &&
        status !== "success" && (
          <div className="upload-resume">
            <span>
              Un projet est déjà disponible.
            </span>

            <Link
              to={buildProjectPath(projectId, "analysis")}
              className="upload-resume-link"
            >
              Reprendre le projet courant
              <ArrowRight size={17} />
            </Link>
          </div>
        )}
    </div>
  );
}