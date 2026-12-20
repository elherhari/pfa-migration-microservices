import { useEffect, useRef, useState } from "react";

import {
  uploadProject,
  validateUploadFile,
} from "../services/projectService";

import {
  ApiError,
  isCancelledError,
  normalizeApiError,
} from "../services/apiErrors";

import { isValidProjectId } from "../utils/projectRoutes";

export default function useUpload() {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("idle");
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const controllerRef = useRef(null);

  const isBusy =
    status === "uploading" ||
    status === "processing";

  useEffect(() => {
    return () => {
      const controller = controllerRef.current;
      controllerRef.current = null;
      controller?.abort();
    };
  }, []);

  function selectFile(selectedFile) {
    if (controllerRef.current) return;

    setError(null);
    setResult(null);
    setProgress(null);

    try {
      validateUploadFile(selectedFile);

      setFile(selectedFile);
      setStatus("ready");
    } catch (err) {
      setFile(null);
      setError(normalizeApiError(err));
      setStatus("error");
    }
  }

  function removeFile() {
    if (controllerRef.current) return;

    setFile(null);
    setError(null);
    setResult(null);
    setProgress(null);
    setStatus("idle");
  }

  async function startUpload() {
    if (!file || controllerRef.current) {
      return null;
    }

    const controller = new AbortController();

    controllerRef.current = controller;

    setError(null);
    setResult(null);
    setProgress(null);
    setStatus("uploading");

    try {
      const response = await uploadProject(file, {
        signal: controller.signal,

        onUploadProgress: (event) => {
          if (
            controllerRef.current !== controller ||
            controller.signal.aborted
          ) {
            return;
          }

          const ratio =
            event.total > 0
              ? event.loaded / event.total
              : event.progress;

          if (!Number.isFinite(ratio)) {
            return;
          }

          const percentage = Math.min(
            100,
            Math.max(0, Math.floor(ratio * 100))
          );

          setProgress(percentage);

          if (percentage === 100) {
            setStatus("processing");
          }
        },
      });

      if (
        controllerRef.current !== controller ||
        controller.signal.aborted
      ) {
        return null;
      }

      if (
        !isValidProjectId(response?.projectId) ||
        typeof response.originalFilename !== "string" ||
        !Number.isInteger(response.totalEntries) ||
        response.totalEntries < 0 ||
        !Number.isInteger(response.javaFileCount) ||
        response.javaFileCount < 0 ||
        !Array.isArray(response.javaFiles)
      ) {
        throw new ApiError(
          "La réponse du serveur est invalide.",
          {
            code: "INVALID_UPLOAD_RESPONSE",
          }
        );
      }

      setProgress(100);
      setResult(response);
      setStatus("success");

      return response;
    } catch (err) {
      if (controllerRef.current !== controller) {
        return null;
      }

      if (
        controller.signal.aborted ||
        isCancelledError(err)
      ) {
        setStatus("cancelled");
        setProgress(null);

        return null;
      }

      setError(normalizeApiError(err));
      setStatus("error");

      return null;
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    }
  }

  function cancelUpload() {
    const controller = controllerRef.current;

    if (!controller) return;

    controllerRef.current = null;
    controller.abort();

    setProgress(null);
    setError(null);
    setStatus("cancelled");
  }

  return {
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
  };
}