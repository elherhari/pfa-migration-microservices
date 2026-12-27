import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  Routes,
  Route,
  useParams,
} from "react-router-dom";

import UploadPage from "../../pages/UploadPage";
import ProjectProvider from "../../context/ProjectProvider";
import useProject from "../../hooks/useProject";

import {
  uploadProject,
} from "../../services/projectService";

import {
  ApiError,
} from "../../services/apiErrors";

import {
  PROJECT_ID,
  PREVIOUS_PROJECT_ID,
  createZipFile,
  createTextFile,
  createEmptyZip,
  createOversizedZip,
  createUploadResult,
  createNoJavaResult,
} from "../fixtures/uploadFixtures";

vi.mock(
  "../../services/projectService",
  async (importOriginal) => {
    const actual = await importOriginal();

    return {
      ...actual,
      uploadProject: vi.fn(),
    };
  }
);

const STORAGE_KEY = "microshift:currentProjectId";

function deferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return {
    promise,
    resolve,
    reject,
  };
}

function ProjectProbe() {
  const { projectId } = useProject();

  return (
    <div data-testid="current-project">
      {projectId ?? "NONE"}
    </div>
  );
}

function AnalysisDestination() {
  const { projectId } = useParams();

  return (
    <>
      <h1>Destination analyse test</h1>

      <div data-testid="analysis-project">
        {projectId}
      </div>
    </>
  );
}

function renderUploadPage({
  previousProject = null,
} = {}) {
  if (previousProject) {
    localStorage.setItem(
      STORAGE_KEY,
      previousProject
    );
  }

  const user = userEvent.setup({
    applyAccept: false,
  });

  const view = render(
    <MemoryRouter initialEntries={["/upload"]}>
      <ProjectProvider>
        <ProjectProbe />

        <Routes>
          <Route
            path="/upload"
            element={<UploadPage />}
          />

          <Route
            path="/projects/:projectId/analysis"
            element={<AnalysisDestination />}
          />
        </Routes>
      </ProjectProvider>
    </MemoryRouter>
  );

  return {
    ...view,
    user,
  };
}

function getInput() {
  return screen.getByLabelText(
    "Sélectionner une archive ZIP"
  );
}

function getSubmitButton() {
  return screen.getByRole("button", {
    name: "Importer le projet",
  });
}

function getContinueButton() {
  return screen.getByRole("button", {
    name: "Continuer vers l'analyse",
  });
}

function getResetButton() {
  return screen.getByRole("button", {
    name: "Importer un autre projet",
  });
}

function getCancelButton() {
  return screen.getByRole("button", {
    name: "Annuler la requête",
  });
}

function getRemoveButton() {
  return screen.getByRole("button", {
    name: "Retirer le fichier sélectionné",
  });
}

async function selectZip(
  user,
  file = createZipFile()
) {
  await user.upload(getInput(), file);

  return file;
}

async function submitZip(
  user,
  file = createZipFile()
) {
  await selectZip(user, file);
  await user.click(getSubmitButton());

  return file;
}

function expectCurrentProject(projectId) {
  expect(
    screen.getByTestId("current-project")
  ).toHaveTextContent(
    projectId ?? "NONE"
  );

  expect(
    localStorage.getItem(STORAGE_KEY)
  ).toBe(projectId);
}

beforeEach(() => {
  vi.mocked(uploadProject).mockReset();

  vi.mocked(uploadProject).mockResolvedValue(
    createUploadResult()
  );
});

describe("UploadPage - affichage initial", () => {
  it("affiche le titre de la page", () => {
    renderUploadPage();

    expect(
      screen.getByRole("heading", {
        name: "Importer un projet",
        level: 1,
      })
    ).toBeInTheDocument();
  });

  it("affiche la zone de sélection ZIP", () => {
    renderUploadPage();

    expect(getInput()).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Sélectionner un fichier",
      })
    ).toBeEnabled();
  });

  it("désactive l'importation sans fichier", () => {
    renderUploadPage();

    expect(getSubmitButton()).toBeDisabled();
  });

  it("n'effectue aucune requête au montage", () => {
    renderUploadPage();

    expect(uploadProject).not.toHaveBeenCalled();
  });

  it("affiche les recommandations de sécurité", () => {
    renderUploadPage();

    expect(
      screen.getByRole("heading", {
        name: "Préparation et sécurité du projet",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        /sans mots de passe,\s*secrets ou données confidentielles/
      )
    ).toBeInTheDocument();
  });

  it("ne propose pas de reprise sans projet courant", () => {
    renderUploadPage();

    expect(
      screen.queryByRole("link", {
        name: "Reprendre le projet courant",
      })
    ).not.toBeInTheDocument();

    expectCurrentProject(null);
  });
});

describe("UploadPage - sélection et validation", () => {
  it("active l'importation après sélection valide", async () => {
    const { user } = renderUploadPage();

    const file = await selectZip(user);

    expect(
      screen.getByText(file.name)
    ).toBeInTheDocument();

    expect(getSubmitButton()).toBeEnabled();

    expect(uploadProject).not.toHaveBeenCalled();
  });

  it("permet de retirer le fichier", async () => {
    const { user } = renderUploadPage();

    const file = await selectZip(user);

    await user.click(getRemoveButton());

    expect(
      screen.queryByText(file.name)
    ).not.toBeInTheDocument();

    expect(getSubmitButton()).toBeDisabled();
  });

  it("permet de remplacer un fichier", async () => {
    const { user } = renderUploadPage();

    await selectZip(
      user,
      createZipFile("first.zip")
    );

    await selectZip(
      user,
      createZipFile("second.zip")
    );

    expect(
      screen.queryByText("first.zip")
    ).not.toBeInTheDocument();

    expect(
      screen.getByText("second.zip")
    ).toBeInTheDocument();
  });

  it.each([
    ["extension invalide", createTextFile],
    ["archive vide", createEmptyZip],
    ["archive trop volumineuse", createOversizedZip],
  ])(
    "refuse une sélection : %s",
    async (_label, factory) => {
      const { user } = renderUploadPage();

      await user.upload(
        getInput(),
        factory()
      );

      expect(
        screen.getByRole("alert")
      ).toHaveTextContent(
        "Importation impossible"
      );

      expect(getSubmitButton()).toBeDisabled();

      expect(
        uploadProject
      ).not.toHaveBeenCalled();
    }
  );

  it("efface l'erreur après une sélection valide", async () => {
    const { user } = renderUploadPage();

    await user.upload(
      getInput(),
      createTextFile()
    );

    expect(
      screen.getByRole("alert")
    ).toBeInTheDocument();

    await selectZip(user);

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();

    expect(getSubmitButton()).toBeEnabled();
  });

  it("accepte un fichier ZIP déposé", () => {
    const { container } = renderUploadPage();

    const file = createZipFile();

    fireEvent.drop(
      container.querySelector(".upload-dropzone"),
      {
        dataTransfer: {
          files: [file],
        },
      }
    );

    expect(
      screen.getByText(file.name)
    ).toBeInTheDocument();

    expect(getSubmitButton()).toBeEnabled();
  });

  it("refuse un fichier invalide déposé", () => {
    const { container } = renderUploadPage();

    fireEvent.drop(
      container.querySelector(".upload-dropzone"),
      {
        dataTransfer: {
          files: [createTextFile()],
        },
      }
    );

    expect(
      screen.getByRole("alert")
    ).toBeInTheDocument();

    expect(getSubmitButton()).toBeDisabled();
  });
});

describe("UploadPage - transfert et progression", () => {
  it("transmet le fichier au service d'importation", async () => {
    const { user } = renderUploadPage();

    const file = await submitZip(user);

    expect(uploadProject).toHaveBeenCalledTimes(1);

    expect(uploadProject).toHaveBeenCalledWith(
      file,
      expect.objectContaining({
        signal: expect.any(AbortSignal),
        onUploadProgress: expect.any(Function),
      })
    );
  });

  it("affiche une progression indéterminée au démarrage", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user } = renderUploadPage();

    await submitZip(user);

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Envoi du fichier...");

    expect(
      screen.getByRole("progressbar")
    ).not.toHaveAttribute("aria-valuenow");
  });

  it("actualise la progression du transfert", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user } = renderUploadPage();

    await submitZip(user);

    const options =
      vi.mocked(uploadProject).mock.calls[0][1];

    act(() => {
      options.onUploadProgress({
        loaded: 500,
        total: 1000,
      });
    });

    expect(
      screen.getByRole("progressbar")
    ).toHaveAttribute("aria-valuenow", "50");

    expect(
      screen.getByText("50 %")
    ).toBeInTheDocument();
  });

  it("affiche le traitement serveur à 100 pour cent", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user } = renderUploadPage();

    await submitZip(user);

    const options =
      vi.mocked(uploadProject).mock.calls[0][1];

    act(() => {
      options.onUploadProgress({
        loaded: 1000,
        total: 1000,
      });
    });

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "Traitement de l'archive..."
    );

    expect(
      screen.getByRole("progressbar")
    ).toHaveAttribute("aria-valuenow", "100");

    expect(
      screen.queryByText(
        "Projet importé avec succès"
      )
    ).not.toBeInTheDocument();
  });

  it("désactive la sélection et la suppression pendant le transfert", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user } = renderUploadPage();

    await submitZip(user);

    expect(getInput()).toBeDisabled();
    expect(getRemoveButton()).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "Sélectionner un fichier",
      })
    ).toBeDisabled();

    expect(
      screen.queryByRole("button", {
        name: "Importer le projet",
      })
    ).not.toBeInTheDocument();
  });

  it("ignore un nouveau fichier déposé pendant le transfert", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user, container } =
      renderUploadPage();

    const file = await submitZip(user);

    fireEvent.drop(
      container.querySelector(".upload-dropzone"),
      {
        dataTransfer: {
          files: [
            createZipFile("replacement.zip"),
          ],
        },
      }
    );

    expect(
      screen.getByText(file.name)
    ).toBeInTheDocument();

    expect(
      screen.queryByText("replacement.zip")
    ).not.toBeInTheDocument();

    expect(uploadProject).toHaveBeenCalledTimes(1);
  });

  it("masque la reprise du projet courant pendant le transfert", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user } = renderUploadPage({
      previousProject: PREVIOUS_PROJECT_ID,
    });

    await submitZip(user);

    expect(
      screen.queryByRole("link", {
        name: "Reprendre le projet courant",
      })
    ).not.toBeInTheDocument();

    expectCurrentProject(PREVIOUS_PROJECT_ID);
  });
});

describe("UploadPage - importation réussie", () => {
  it("affiche le résultat retourné par le service", async () => {
    const { user } = renderUploadPage();

    await submitZip(user);

    expect(
      await screen.findByRole("heading", {
        name: "Projet importé avec succès",
      })
    ).toBeInTheDocument();

    expect(
  screen.getByText(PROJECT_ID, {
    selector: "code",
  })
).toBeInTheDocument();

    expect(getContinueButton()).toBeEnabled();
  });

  it("enregistre le nouveau projet dans le contexte et le stockage", async () => {
    const { user } = renderUploadPage();

    await submitZip(user);

    await waitFor(() => {
      expectCurrentProject(PROJECT_ID);
    });
  });

  it("remplace le projet courant après un import exploitable", async () => {
    const { user } = renderUploadPage({
      previousProject: PREVIOUS_PROJECT_ID,
    });

    await submitZip(user);

    await waitFor(() => {
      expectCurrentProject(PROJECT_ID);
    });
  });

  it("ne navigue pas automatiquement après le succès", async () => {
    const { user } = renderUploadPage();

    await submitZip(user);

    await screen.findByRole("heading", {
      name: "Projet importé avec succès",
    });

    expect(
      screen.getByRole("heading", {
        name: "Importer un projet",
        level: 1,
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByTestId("analysis-project")
    ).not.toBeInTheDocument();
  });

  it("navigue vers l'analyse du bon projet", async () => {
    const { user } = renderUploadPage();

    await submitZip(user);

    await screen.findByRole("heading", {
      name: "Projet importé avec succès",
    });

    await user.click(getContinueButton());

    expect(
      screen.getByRole("heading", {
        name: "Destination analyse test",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByTestId("analysis-project")
    ).toHaveTextContent(PROJECT_ID);

    expectCurrentProject(PROJECT_ID);
  });

  it("permet une nouvelle importation sans perdre le projet courant", async () => {
    const { user } = renderUploadPage();

    await submitZip(user);

    await screen.findByRole("heading", {
      name: "Projet importé avec succès",
    });

    await user.click(getResetButton());

    expect(getInput()).toBeEnabled();
    expect(getSubmitButton()).toBeDisabled();

    expect(
      screen.queryByText(
        "Projet importé avec succès"
      )
    ).not.toBeInTheDocument();

    expectCurrentProject(PROJECT_ID);
  });

  it("permet d'importer successivement deux projets", async () => {
    vi.mocked(uploadProject)
      .mockResolvedValueOnce(createUploadResult())
      .mockResolvedValueOnce(
        createUploadResult({
          projectId: PREVIOUS_PROJECT_ID,
          originalFilename: "second.zip",
        })
      );

    const { user } = renderUploadPage();

    await submitZip(user);

    await screen.findByRole("heading", {
      name: "Projet importé avec succès",
    });

    await user.click(getResetButton());

    await submitZip(
      user,
      createZipFile("second.zip")
    );

    await waitFor(() => {
      expectCurrentProject(PREVIOUS_PROJECT_ID);
    });

    expect(
      screen.getByText("second.zip")
    ).toBeInTheDocument();

    expect(uploadProject).toHaveBeenCalledTimes(2);
  });
});

describe("UploadPage - archive sans fichiers Java", () => {
  beforeEach(() => {
    vi.mocked(uploadProject).mockResolvedValue(
      createNoJavaResult()
    );
  });

  it("affiche le résultat non exploitable", async () => {
    const { user } = renderUploadPage();

    await submitZip(user);

    expect(
      await screen.findByRole("heading", {
        name: "Archive importée, mais non exploitable",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Analyse statique indisponible"
    );
  });

  it("interdit la poursuite vers l'analyse", async () => {
    const { user } = renderUploadPage();

    await submitZip(user);

    await screen.findByRole("alert");

    expect(getContinueButton()).toBeDisabled();

    await user.click(getContinueButton());

    expect(
      screen.queryByTestId("analysis-project")
    ).not.toBeInTheDocument();
  });

  it("ne crée pas de projet courant si aucun projet n'existe", async () => {
    const { user } = renderUploadPage();

    await submitZip(user);

    await screen.findByRole("alert");

    expectCurrentProject(null);
  });

  it("préserve le projet précédent dans le contexte et le stockage", async () => {
    const { user } = renderUploadPage({
      previousProject: PREVIOUS_PROJECT_ID,
    });

    await submitZip(user);

    await screen.findByRole("alert");

    expectCurrentProject(PREVIOUS_PROJECT_ID);
  });

  it("permet de recommencer après un résultat non exploitable", async () => {
    const { user } = renderUploadPage({
      previousProject: PREVIOUS_PROJECT_ID,
    });

    await submitZip(user);

    await screen.findByRole("alert");

    await user.click(getResetButton());

    expect(getSubmitButton()).toBeDisabled();

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "Reprendre le projet courant",
      })
    ).toBeInTheDocument();

    expectCurrentProject(PREVIOUS_PROJECT_ID);
  });
});

describe("UploadPage - erreurs du serveur", () => {
  it.each([
    [400, "Archive ZIP invalide."],
    [413, "Archive trop volumineuse."],
    [500, "Erreur interne du serveur."],
  ])(
    "affiche une erreur HTTP %s",
    async (status, message) => {
      vi.mocked(uploadProject)
        .mockRejectedValueOnce(
          new ApiError(message, {
            status,
            code: `HTTP_${status}`,
          })
        );

      const { user } = renderUploadPage();

      await submitZip(user);

      const alert = await screen.findByRole(
        "alert"
      );

      expect(alert).toHaveTextContent(
        "Importation impossible"
      );

      expect(alert).toHaveTextContent(message);

      expect(getSubmitButton()).toBeEnabled();
    }
  );

  it.each([
    ["NETWORK_ERROR", "Serveur inaccessible."],
    ["TIMEOUT", "Délai de réponse dépassé."],
  ])(
    "affiche une erreur %s",
    async (code, message) => {
      vi.mocked(uploadProject)
        .mockRejectedValueOnce(
          new ApiError(message, { code })
        );

      const { user } = renderUploadPage();

      await submitZip(user);

      expect(
        await screen.findByRole("alert")
      ).toHaveTextContent(message);
    }
  );

  it("conserve le fichier après un échec", async () => {
    vi.mocked(uploadProject)
      .mockRejectedValueOnce(
        new ApiError("Erreur serveur.")
      );

    const { user } = renderUploadPage();

    const file = await submitZip(user);

    await screen.findByRole("alert");

    expect(
      screen.getByText(file.name)
    ).toBeInTheDocument();

    expect(getSubmitButton()).toBeEnabled();
  });

  it("préserve le projet précédent après une erreur", async () => {
    vi.mocked(uploadProject)
      .mockRejectedValueOnce(
        new ApiError("Erreur serveur.")
      );

    const { user } = renderUploadPage({
      previousProject: PREVIOUS_PROJECT_ID,
    });

    await submitZip(user);

    await screen.findByRole("alert");

    expectCurrentProject(PREVIOUS_PROJECT_ID);
  });

  it("permet de relancer une importation après une erreur", async () => {
    vi.mocked(uploadProject)
      .mockRejectedValueOnce(
        new ApiError("Erreur temporaire.")
      );

    const { user } = renderUploadPage();

    await submitZip(user);

    await screen.findByRole("alert");

    await user.click(getSubmitButton());

    expect(
      await screen.findByRole("heading", {
        name: "Projet importé avec succès",
      })
    ).toBeInTheDocument();

    expect(uploadProject).toHaveBeenCalledTimes(2);

    expectCurrentProject(PROJECT_ID);
  });

  it("refuse une réponse serveur invalide", async () => {
    vi.mocked(uploadProject)
      .mockResolvedValueOnce({
        projectId: "invalid",
      });

    const { user } = renderUploadPage({
      previousProject: PREVIOUS_PROJECT_ID,
    });

    await submitZip(user);

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "La réponse du serveur est invalide."
    );

    expectCurrentProject(PREVIOUS_PROJECT_ID);
  });
});

describe("UploadPage - annulation et concurrence", () => {
  it("annule le signal de la requête", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user } = renderUploadPage();

    await submitZip(user);

    const options =
      vi.mocked(uploadProject).mock.calls[0][1];

    await user.click(getCancelButton());

    expect(options.signal.aborted).toBe(true);

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Requête annulée");
  });

  it("conserve le fichier après annulation", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user } = renderUploadPage();

    const file = await submitZip(user);

    await user.click(getCancelButton());

    expect(
      screen.getByText(file.name)
    ).toBeInTheDocument();

    expect(getSubmitButton()).toBeEnabled();
    expect(getRemoveButton()).toBeEnabled();
  });

  it("préserve le projet précédent après annulation", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user } = renderUploadPage({
      previousProject: PREVIOUS_PROJECT_ID,
    });

    await submitZip(user);

    await user.click(getCancelButton());

    expectCurrentProject(PREVIOUS_PROJECT_ID);
  });

  it("ignore une réponse tardive après annulation", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user } = renderUploadPage({
      previousProject: PREVIOUS_PROJECT_ID,
    });

    await submitZip(user);

    await user.click(getCancelButton());

    await act(async () => {
      pending.resolve(createUploadResult());
    });

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Requête annulée");

    expectCurrentProject(PREVIOUS_PROJECT_ID);
  });

  it("ignore une erreur tardive après annulation", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user } = renderUploadPage();

    await submitZip(user);

    await user.click(getCancelButton());

    await act(async () => {
      pending.reject(
        new ApiError("Erreur tardive.")
      );
    });

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Requête annulée");
  });

  it("permet de recommencer après annulation", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user } = renderUploadPage();

    await submitZip(user);

    await user.click(getCancelButton());

    await user.click(getSubmitButton());

    expect(
      await screen.findByRole("heading", {
        name: "Projet importé avec succès",
      })
    ).toBeInTheDocument();

    expect(uploadProject).toHaveBeenCalledTimes(2);

    expectCurrentProject(PROJECT_ID);
  });

  it("protège le nouveau résultat contre une ancienne réponse", async () => {
    const first = deferred();
    const second = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { user } = renderUploadPage();

    await submitZip(user);

    await user.click(getCancelButton());
    await user.click(getSubmitButton());

    await act(async () => {
      second.resolve(
        createUploadResult({
          projectId: PREVIOUS_PROJECT_ID,
        })
      );
    });

    await waitFor(() => {
      expectCurrentProject(PREVIOUS_PROJECT_ID);
    });

    await act(async () => {
      first.resolve(createUploadResult());
    });

    expectCurrentProject(PREVIOUS_PROJECT_ID);

    expect(
      screen.queryByText(PROJECT_ID)
    ).not.toBeInTheDocument();
  });

  it("annule la requête au démontage de la page", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user, unmount } =
      renderUploadPage();

    await submitZip(user);

    const options =
      vi.mocked(uploadProject).mock.calls[0][1];

    unmount();

    expect(options.signal.aborted).toBe(true);

    await act(async () => {
      pending.resolve(createUploadResult());
    });

    expect(
      localStorage.getItem(STORAGE_KEY)
    ).toBeNull();
  });
});

describe("UploadPage - reprise du projet courant", () => {
  it("affiche le lien de reprise", () => {
    renderUploadPage({
      previousProject: PREVIOUS_PROJECT_ID,
    });

    expect(
      screen.getByRole("link", {
        name: "Reprendre le projet courant",
      })
    ).toHaveAttribute(
      "href",
      `/projects/${PREVIOUS_PROJECT_ID}/analysis`
    );
  });

  it("navigue vers l'analyse du projet précédent", async () => {
    const { user } = renderUploadPage({
      previousProject: PREVIOUS_PROJECT_ID,
    });

    await user.click(
      screen.getByRole("link", {
        name: "Reprendre le projet courant",
      })
    );

    expect(
      screen.getByTestId("analysis-project")
    ).toHaveTextContent(PREVIOUS_PROJECT_ID);

    expectCurrentProject(PREVIOUS_PROJECT_ID);

    expect(uploadProject).not.toHaveBeenCalled();
  });

  it("conserve le projet précédent après une sélection invalide", async () => {
    const { user } = renderUploadPage({
      previousProject: PREVIOUS_PROJECT_ID,
    });

    await user.upload(
      getInput(),
      createTextFile()
    );

    expect(
      screen.getByRole("alert")
    ).toBeInTheDocument();

    expectCurrentProject(PREVIOUS_PROJECT_ID);

    expect(
      screen.getByRole("link", {
        name: "Reprendre le projet courant",
      })
    ).toBeInTheDocument();
  });

  it("rétablit le lien de reprise après annulation", async () => {
    const pending = deferred();

    vi.mocked(uploadProject)
      .mockReturnValueOnce(pending.promise);

    const { user } = renderUploadPage({
      previousProject: PREVIOUS_PROJECT_ID,
    });

    await submitZip(user);

    await user.click(getCancelButton());

    expect(
      screen.getByRole("link", {
        name: "Reprendre le projet courant",
      })
    ).toBeInTheDocument();

    expectCurrentProject(PREVIOUS_PROJECT_ID);
  });
});
describe("UploadPage - présentation compacte", () => {
  it("rend le projet courant accessible avant la sélection de fichier", async () => {
    const { user } = renderUploadPage({ previousProject: PREVIOUS_PROJECT_ID });
    await user.tab();
    expect(screen.getByRole("link", { name: "Reprendre le projet courant" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Sélectionner un fichier" })).toHaveFocus();
  });

  it("conserve la consigne de sécurité et la limite de taille", () => {
    renderUploadPage();
    expect(screen.getByText(/Format ZIP uniquement · Maximum 100 Mo/)).toBeVisible();
    expect(screen.getByText(/sans mots de passe,\s*secrets ou données confidentielles/))
      .toBeVisible();
  });

  it("conserve les consignes en cas de fichier invalide", async () => {
    const { user } = renderUploadPage();
    await user.upload(getInput(), createTextFile());
    expect(screen.getByRole("alert")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Préparation et sécurité du projet" }))
      .toBeVisible();
    expect(getSubmitButton()).toBeDisabled();
  });
});
