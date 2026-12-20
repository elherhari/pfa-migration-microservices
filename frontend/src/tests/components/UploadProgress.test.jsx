import {
  describe,
  it,
  expect,
  vi,
} from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import UploadProgress from "../../components/upload/UploadProgress";

function renderProgress(props = {}) {
  const onCancel = vi.fn();

  const view = render(
    <UploadProgress
      progress={null}
      status="uploading"
      onCancel={onCancel}
      {...props}
    />
  );

  const progressbar = screen.getByRole(
    "progressbar",
    {
      name: "Progression du transfert",
    }
  );

  const fill = progressbar.querySelector(
    ".upload-progress-fill"
  );

  const button = screen.getByRole("button", {
    name: "Annuler la requête",
  });

  return {
    ...view,
    onCancel,
    progressbar,
    fill,
    button,
  };
}

describe("UploadProgress - affichage", () => {
  it("affiche le statut d'envoi", () => {
    renderProgress();

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Envoi du fichier...");
  });

  it("affiche les instructions pendant le transfert", () => {
    renderProgress();

    expect(
      screen.getByText(
        "Veuillez patienter pendant le transfert de votre archive."
      )
    ).toBeInTheDocument();
  });

  it("affiche une barre de progression accessible", () => {
    const { progressbar } = renderProgress();

    expect(progressbar).toBeInTheDocument();
  });

  it("affiche une animation de chargement", () => {
    const { container } = renderProgress();

    expect(
      container.querySelector(".upload-spinner")
    ).toBeInTheDocument();
  });

  it("affiche le bouton d'annulation", () => {
    const { button } = renderProgress();

    expect(button).toBeInTheDocument();
    expect(button).toBeEnabled();
  });

  it("utilise un bouton de type button", () => {
    const { button } = renderProgress();

    expect(button).toHaveAttribute(
      "type",
      "button"
    );
  });
});

describe("UploadProgress - progression indéterminée", () => {
  it("n'affiche aucun pourcentage lorsque progress est null", () => {
    renderProgress();

    expect(
      screen.queryByText(/^\d+\s*%$/)
    ).not.toBeInTheDocument();
  });

  it("applique la classe indéterminée", () => {
    const { fill } = renderProgress();

    expect(fill).toHaveClass(
      "upload-progress-indeterminate"
    );
  });

  it("utilise une largeur visuelle de 35 pour cent", () => {
    const { fill } = renderProgress();

    expect(fill.style.width).toBe("35%");
  });

  it("ne définit pas aria-valuenow", () => {
    const { progressbar } = renderProgress();

    expect(progressbar).not.toHaveAttribute(
      "aria-valuenow"
    );
  });

  it("conserve les bornes accessibles", () => {
    const { progressbar } = renderProgress();

    expect(progressbar).toHaveAttribute(
      "aria-valuemin",
      "0"
    );

    expect(progressbar).toHaveAttribute(
      "aria-valuemax",
      "100"
    );
  });
});

describe("UploadProgress - progression déterminée", () => {
  it.each([
    0,
    1,
    25,
    33,
    50,
    75,
    99,
    100,
  ])(
    "affiche correctement une progression de %s pour cent",
    (progress) => {
      const { progressbar, fill } =
        renderProgress({
          progress,
        });

      expect(
        screen.getByText(`${progress} %`, {
          exact: true,
        })
      ).toBeInTheDocument();

      expect(fill.style.width).toBe(
        `${progress}%`
      );

      expect(progressbar).toHaveAttribute(
        "aria-valuenow",
        String(progress)
      );

      expect(fill).not.toHaveClass(
        "upload-progress-indeterminate"
      );
    }
  );

  it("conserve les bornes entre 0 et 100", () => {
    const { progressbar } = renderProgress({
      progress: 50,
    });

    expect(progressbar).toHaveAttribute(
      "aria-valuemin",
      "0"
    );

    expect(progressbar).toHaveAttribute(
      "aria-valuemax",
      "100"
    );
  });

  it("ne confond pas zéro avec une progression indéterminée", () => {
    const { fill, progressbar } =
      renderProgress({
        progress: 0,
      });

    expect(fill.style.width).toBe("0%");

    expect(fill).not.toHaveClass(
      "upload-progress-indeterminate"
    );

    expect(progressbar).toHaveAttribute(
      "aria-valuenow",
      "0"
    );
  });
});

describe("UploadProgress - traitement serveur", () => {
  it("affiche le statut de traitement de l'archive", () => {
    renderProgress({
      status: "processing",
      progress: 100,
    });

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "Traitement de l'archive..."
    );
  });

  it("affiche les instructions de traitement serveur", () => {
    renderProgress({
      status: "processing",
      progress: 100,
    });

    expect(
      screen.getByText(
        "Le transfert est terminé. Le serveur extrait l'archive et identifie les fichiers Java."
      )
    ).toBeInTheDocument();
  });

  it("ne conserve pas le message d'envoi", () => {
    renderProgress({
      status: "processing",
      progress: 100,
    });

    expect(
      screen.queryByText("Envoi du fichier...")
    ).not.toBeInTheDocument();
  });

  it("affiche une barre complète pendant le traitement", () => {
    const { fill, progressbar } =
      renderProgress({
        status: "processing",
        progress: 100,
      });

    expect(fill.style.width).toBe("100%");

    expect(progressbar).toHaveAttribute(
      "aria-valuenow",
      "100"
    );
  });

  it("conserve l'animation pendant le traitement", () => {
    const { container } = renderProgress({
      status: "processing",
      progress: 100,
    });

    expect(
      container.querySelector(".upload-spinner")
    ).toBeInTheDocument();
  });

  it("permet toujours l'annulation pendant le traitement", async () => {
    const user = userEvent.setup();

    const { button, onCancel } =
      renderProgress({
        status: "processing",
        progress: 100,
      });

    expect(button).toBeEnabled();

    await user.click(button);

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe("UploadProgress - annulation", () => {
  it("appelle onCancel lors du clic", async () => {
    const user = userEvent.setup();

    const { button, onCancel } =
      renderProgress();

    await user.click(button);

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("n'appelle pas onCancel au montage", () => {
    const { onCancel } = renderProgress();

    expect(onCancel).not.toHaveBeenCalled();
  });

  it("permet l'annulation avec une progression connue", async () => {
    const user = userEvent.setup();

    const { button, onCancel } =
      renderProgress({
        progress: 45,
      });

    await user.click(button);

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("délègue la gestion de l'annulation au parent", async () => {
    const user = userEvent.setup();

    const { button, onCancel, progressbar } =
      renderProgress({
        progress: 50,
      });

    await user.click(button);

    expect(onCancel).toHaveBeenCalledTimes(1);

    expect(progressbar).toHaveAttribute(
      "aria-valuenow",
      "50"
    );

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Envoi du fichier...");
  });
});

describe("UploadProgress - mise à jour", () => {
  it("passe d'une progression indéterminée à déterminée", () => {
    const view = renderProgress();

    view.rerender(
      <UploadProgress
        progress={25}
        status="uploading"
        onCancel={view.onCancel}
      />
    );

    expect(view.fill.style.width).toBe("25%");

    expect(view.fill).not.toHaveClass(
      "upload-progress-indeterminate"
    );

    expect(view.progressbar).toHaveAttribute(
      "aria-valuenow",
      "25"
    );
  });

  it("actualise le pourcentage pendant le transfert", () => {
    const view = renderProgress({
      progress: 25,
    });

    view.rerender(
      <UploadProgress
        progress={75}
        status="uploading"
        onCancel={view.onCancel}
      />
    );

    expect(
      screen.queryByText("25 %")
    ).not.toBeInTheDocument();

    expect(
      screen.getByText("75 %")
    ).toBeInTheDocument();

    expect(view.fill.style.width).toBe("75%");
  });

  it("passe de l'envoi au traitement serveur", () => {
    const view = renderProgress({
      progress: 99,
    });

    view.rerender(
      <UploadProgress
        progress={100}
        status="processing"
        onCancel={view.onCancel}
      />
    );

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "Traitement de l'archive..."
    );

    expect(
      screen.getByText("100 %")
    ).toBeInTheDocument();
  });

  it("revient à une progression indéterminée", () => {
    const view = renderProgress({
      progress: 50,
    });

    view.rerender(
      <UploadProgress
        progress={null}
        status="uploading"
        onCancel={view.onCancel}
      />
    );

    expect(view.fill).toHaveClass(
      "upload-progress-indeterminate"
    );

    expect(view.fill.style.width).toBe("35%");

    expect(view.progressbar).not.toHaveAttribute(
      "aria-valuenow"
    );

    expect(
      screen.queryByText("50 %")
    ).not.toBeInTheDocument();
  });
});

describe("UploadProgress - accessibilité clavier", () => {
  it("permet d'atteindre le bouton avec Tab", async () => {
    const user = userEvent.setup();

    const { button } = renderProgress();

    await user.tab();

    expect(button).toHaveFocus();
  });

  it("permet l'annulation avec Entrée", async () => {
    const user = userEvent.setup();

    const { onCancel } = renderProgress();

    await user.tab();
    await user.keyboard("{Enter}");

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("permet l'annulation avec Espace", async () => {
    const user = userEvent.setup();

    const { onCancel } = renderProgress();

    await user.tab();
    await user.keyboard(" ");

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});