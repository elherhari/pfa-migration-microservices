import {
  describe,
  it,
  expect,
  vi,
} from "vitest";

import {
  render,
  screen,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import UploadSuccess from "../../components/upload/UploadSuccess";

import {
  PROJECT_ID,
  PREVIOUS_PROJECT_ID,
  createUploadResult,
  createNoJavaResult,
} from "../fixtures/uploadFixtures";

function renderSuccess(props = {}) {
  const onContinue = vi.fn();
  const onReset = vi.fn();

  const result = createUploadResult();

  const view = render(
    <UploadSuccess
      result={result}
      onContinue={onContinue}
      onReset={onReset}
      {...props}
    />
  );

  const continueButton = screen.getByRole(
    "button",
    {
      name: "Continuer vers l'analyse",
    }
  );

  const resetButton = screen.getByRole(
    "button",
    {
      name: "Importer un autre projet",
    }
  );

  return {
    ...view,
    onContinue,
    onReset,
    continueButton,
    resetButton,
  };
}

function getResultCard(label) {
  return within(
    screen.getByText(label).closest(
      ".upload-result-card"
    )
  );
}

describe("UploadSuccess - importation réussie", () => {
  it("affiche le titre de succès", () => {
    renderSuccess();

    expect(
      screen.getByRole("heading", {
        name: "Projet importé avec succès",
        level: 2,
      })
    ).toBeInTheDocument();
  });

  it("annonce le résultat avec role status", () => {
    renderSuccess();

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "Projet importé avec succès"
    );
  });

  it("confirme le traitement de l'archive", () => {
    renderSuccess();

    expect(
      screen.getByText(
        "Votre archive a été traitée par le serveur."
      )
    ).toBeInTheDocument();
  });

  it("affiche l'icône de succès", () => {
    const { container } = renderSuccess();

    const icon = container.querySelector(
      ".upload-success-icon"
    );

    expect(icon).toBeInTheDocument();

    expect(icon).not.toHaveClass(
      "upload-warning-icon"
    );
  });

  it("n'affiche aucun avertissement", () => {
    renderSuccess();

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();
  });

  it("n'affiche pas le titre d'archive non exploitable", () => {
    renderSuccess();

    expect(
      screen.queryByText(
        "Archive importée, mais non exploitable"
      )
    ).not.toBeInTheDocument();
  });

  it("autorise la poursuite vers l'analyse", () => {
    const { continueButton } =
      renderSuccess();

    expect(continueButton).toBeEnabled();
  });

  it("autorise une nouvelle importation", () => {
    const { resetButton } = renderSuccess();

    expect(resetButton).toBeEnabled();
  });
});

describe("UploadSuccess - informations du résultat", () => {
  it("affiche le libellé de l'archive", () => {
    renderSuccess();

    expect(
      screen.getByText("Archive importée")
    ).toBeInTheDocument();
  });

  it("affiche le nom de l'archive", () => {
    renderSuccess();

    expect(
      getResultCard("Archive importée")
        .getByText("gestion-rdv.zip")
    ).toBeInTheDocument();
  });

  it("affiche le nom complet dans title", () => {
    renderSuccess();

    expect(
      screen.getByText("gestion-rdv.zip")
    ).toHaveAttribute(
      "title",
      "gestion-rdv.zip"
    );
  });

  it("affiche un nom long avec accents", () => {
    const filename =
      "Application Java gestion des rendez-vous été.zip";

    renderSuccess({
      result: createUploadResult({
        originalFilename: filename,
      }),
    });

    expect(
      screen.getByText(filename)
    ).toHaveAttribute("title", filename);
  });

  it("affiche le nombre d'entrées de l'archive", () => {
    renderSuccess();

    expect(
      getResultCard("Entrées de l'archive")
        .getByText("104")
    ).toBeInTheDocument();
  });

  it("affiche le nombre de fichiers Java", () => {
    renderSuccess();

    expect(
      getResultCard("Fichiers Java détectés")
        .getByText("42")
    ).toBeInTheDocument();
  });

  it("affiche le libellé de l'identifiant", () => {
    renderSuccess();

    expect(
      screen.getByText("Identifiant du projet")
    ).toBeInTheDocument();
  });

  it("affiche l'identifiant exact du projet", () => {
    renderSuccess();

    expect(
      screen.getByText(PROJECT_ID)
    ).toBeInTheDocument();
  });

  it("affiche l'identifiant dans un élément code", () => {
    renderSuccess();

    expect(
      screen.getByText(PROJECT_ID).tagName
    ).toBe("CODE");
  });

  it.each([
    [1, 1],
    [50, 12],
    [1000, 250],
  ])(
    "affiche %s entrées et %s fichiers Java",
    (totalEntries, javaFileCount) => {
      renderSuccess({
        result: createUploadResult({
          totalEntries,
          javaFileCount,
          javaFiles: Array.from(
            { length: javaFileCount },
            (_, index) =>
              `src/Class${index + 1}.java`
          ),
        }),
      });

      expect(
        getResultCard("Entrées de l'archive")
          .getByText(String(totalEntries))
      ).toBeInTheDocument();

      expect(
        getResultCard("Fichiers Java détectés")
          .getByText(String(javaFileCount))
      ).toBeInTheDocument();
    }
  );
});

describe("UploadSuccess - archive sans fichiers Java", () => {
  it("affiche le titre d'archive non exploitable", () => {
    renderSuccess({
      result: createNoJavaResult(),
    });

    expect(
      screen.getByRole("heading", {
        name: "Archive importée, mais non exploitable",
      })
    ).toBeInTheDocument();
  });

  it("annonce le résultat non exploitable", () => {
    renderSuccess({
      result: createNoJavaResult(),
    });

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "Archive importée, mais non exploitable"
    );
  });

  it("explique l'absence de fichiers Java", () => {
    renderSuccess({
      result: createNoJavaResult(),
    });

    expect(
      screen.getByText(
        "L'archive ne contient aucun fichier Java détecté."
      )
    ).toBeInTheDocument();
  });

  it("affiche un avertissement accessible", () => {
    renderSuccess({
      result: createNoJavaResult(),
    });

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Analyse statique indisponible"
    );
  });

  it("demande une archive contenant du code Java", () => {
    renderSuccess({
      result: createNoJavaResult(),
    });

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Veuillez importer une archive contenant le code source d'une application Java."
    );
  });

  it("informe que le projet courant reste inchangé", () => {
    renderSuccess({
      result: createNoJavaResult(),
    });

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Votre projet courant, s'il existe, reste inchangé."
    );
  });

  it("applique le style d'avertissement", () => {
    const { container } = renderSuccess({
      result: createNoJavaResult(),
    });

    expect(
      container.querySelector(
        ".upload-success-icon"
      )
    ).toHaveClass("upload-warning-icon");

    expect(
      screen.getByRole("heading", {
        level: 2,
      })
    ).toHaveClass("upload-warning-title");
  });

  it("affiche zéro fichier Java", () => {
    renderSuccess({
      result: createNoJavaResult(),
    });

    expect(
      getResultCard("Fichiers Java détectés")
        .getByText("0")
    ).toBeInTheDocument();
  });

  it("conserve les informations de l'archive", () => {
    renderSuccess({
      result: createNoJavaResult(),
    });

    expect(
      getResultCard("Archive importée")
        .getByText("documentation.zip")
    ).toBeInTheDocument();

    expect(
      getResultCard("Entrées de l'archive")
        .getByText("47")
    ).toBeInTheDocument();

    expect(
      screen.getByText(PROJECT_ID)
    ).toBeInTheDocument();
  });

  it("désactive la poursuite vers l'analyse", () => {
    const { continueButton } =
      renderSuccess({
        result: createNoJavaResult(),
      });

    expect(continueButton).toBeDisabled();
  });

  it("empêche l'appel de onContinue", async () => {
    const user = userEvent.setup();

    const {
      continueButton,
      onContinue,
    } = renderSuccess({
      result: createNoJavaResult(),
    });

    await user.click(continueButton);

    expect(onContinue).not.toHaveBeenCalled();
  });

  it("autorise une nouvelle importation", async () => {
    const user = userEvent.setup();

    const {
      resetButton,
      onReset,
    } = renderSuccess({
      result: createNoJavaResult(),
    });

    expect(resetButton).toBeEnabled();

    await user.click(resetButton);

    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("n'affiche pas le titre de succès standard", () => {
    renderSuccess({
      result: createNoJavaResult(),
    });

    expect(
      screen.queryByText(
        "Projet importé avec succès"
      )
    ).not.toBeInTheDocument();
  });
});

describe("UploadSuccess - actions utilisateur", () => {
  it("appelle onContinue lors du clic", async () => {
    const user = userEvent.setup();

    const {
      continueButton,
      onContinue,
    } = renderSuccess();

    await user.click(continueButton);

    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("n'appelle pas onReset lors de la poursuite", async () => {
    const user = userEvent.setup();

    const {
      continueButton,
      onReset,
    } = renderSuccess();

    await user.click(continueButton);

    expect(onReset).not.toHaveBeenCalled();
  });

  it("appelle onReset lors d'une nouvelle importation", async () => {
    const user = userEvent.setup();

    const {
      resetButton,
      onReset,
    } = renderSuccess();

    await user.click(resetButton);

    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("n'appelle pas onContinue lors de la réinitialisation", async () => {
    const user = userEvent.setup();

    const {
      resetButton,
      onContinue,
    } = renderSuccess();

    await user.click(resetButton);

    expect(onContinue).not.toHaveBeenCalled();
  });

  it("n'exécute aucune action automatiquement", () => {
    const {
      onContinue,
      onReset,
    } = renderSuccess();

    expect(onContinue).not.toHaveBeenCalled();
    expect(onReset).not.toHaveBeenCalled();
  });

  it("utilise des boutons de type button", () => {
    const {
      continueButton,
      resetButton,
    } = renderSuccess();

    expect(continueButton).toHaveAttribute(
      "type",
      "button"
    );

    expect(resetButton).toHaveAttribute(
      "type",
      "button"
    );
  });
});

describe("UploadSuccess - mise à jour du résultat", () => {
  it("actualise les informations du projet", () => {
    const view = renderSuccess();

    const secondResult = createUploadResult({
      projectId: PREVIOUS_PROJECT_ID,
      originalFilename: "second.zip",
      totalEntries: 20,
      javaFileCount: 5,
      javaFiles: [
        "A.java",
        "B.java",
        "C.java",
        "D.java",
        "E.java",
      ],
    });

    view.rerender(
      <UploadSuccess
        result={secondResult}
        onContinue={view.onContinue}
        onReset={view.onReset}
      />
    );

    expect(
      screen.queryByText(PROJECT_ID)
    ).not.toBeInTheDocument();

    expect(
      screen.getByText(PREVIOUS_PROJECT_ID)
    ).toBeInTheDocument();

    expect(
      getResultCard("Archive importée")
        .getByText("second.zip")
    ).toBeInTheDocument();

    expect(
      getResultCard("Entrées de l'archive")
        .getByText("20")
    ).toBeInTheDocument();

    expect(
      getResultCard("Fichiers Java détectés")
        .getByText("5")
    ).toBeInTheDocument();
  });

  it("désactive la poursuite si le nouveau résultat ne contient aucun Java", () => {
    const view = renderSuccess();

    view.rerender(
      <UploadSuccess
        result={createNoJavaResult()}
        onContinue={view.onContinue}
        onReset={view.onReset}
      />
    );

    expect(
      view.continueButton
    ).toBeDisabled();

    expect(
      screen.getByRole("alert")
    ).toBeInTheDocument();
  });

  it("réactive la poursuite avec un résultat exploitable", () => {
    const view = renderSuccess({
      result: createNoJavaResult(),
    });

    view.rerender(
      <UploadSuccess
        result={createUploadResult()}
        onContinue={view.onContinue}
        onReset={view.onReset}
      />
    );

    expect(
      view.continueButton
    ).toBeEnabled();

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();
  });
});

describe("UploadSuccess - accessibilité clavier", () => {
  it("atteint les deux boutons dans l'ordre", async () => {
    const user = userEvent.setup();

    const {
      resetButton,
      continueButton,
    } = renderSuccess();

    await user.tab();

    expect(resetButton).toHaveFocus();

    await user.tab();

    expect(continueButton).toHaveFocus();
  });

  it("permet la réinitialisation avec Entrée", async () => {
    const user = userEvent.setup();

    const { onReset } = renderSuccess();

    await user.tab();
    await user.keyboard("{Enter}");

    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("permet la poursuite avec Entrée", async () => {
    const user = userEvent.setup();

    const { onContinue } = renderSuccess();

    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");

    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("permet la poursuite avec Espace", async () => {
    const user = userEvent.setup();

    const { onContinue } = renderSuccess();

    await user.tab();
    await user.tab();
    await user.keyboard(" ");

    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("ignore le bouton de poursuite désactivé", async () => {
    const user = userEvent.setup();

    const {
      resetButton,
      continueButton,
      onContinue,
    } = renderSuccess({
      result: createNoJavaResult(),
    });

    await user.tab();

    expect(resetButton).toHaveFocus();

    await user.tab();

    expect(continueButton).not.toHaveFocus();

    expect(onContinue).not.toHaveBeenCalled();
  });
});