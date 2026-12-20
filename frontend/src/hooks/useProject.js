import { useContext } from "react";
import { ProjectContext } from "../context/ProjectContext";

export default function useProject() {
  const context = useContext(ProjectContext);

  if (!context) {
    throw new Error(
      "useProject doit être utilisé dans ProjectProvider."
    );
  }

  return context;
}