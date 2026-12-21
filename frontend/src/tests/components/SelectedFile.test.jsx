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

import SelectedFile from "../../components/upload/SelectedFile";

import {
  createZipFile,
  MAX_UPLOAD_SIZE,
} from "../fixtures/uploadFixtures";

function renderSelectedFile(props = {}) {
  const file = createZipFile();
  const onRemove = vi.fn();

  const view = render(
    <SelectedFile
      file={file}
      onRemove={onRemove}
      {...props}
    />
  );

  return {
    ...view,
    file,
    onRemove,
  };
}

describe("SelectedFile - affichage", () => {
  it("n'affiche rien lorsque le fichier est null", () => {
    const { container } = renderSelectedFile({
      file: null,
    });

    expect(container).toBeEmptyDOMElement();
  });

  it("n'affiche rien lorsque le fichier est undefined", () => {
    const { container } = renderSelectedFile({
      file: undefined,
    });

    expect(container).toBeEmptyDOMElement();
  });

  it("affiche le nom du fichier sélectionné", () => {
    const { file } = renderSelectedFile();

    expect(
      screen.getByText(file.name)
    ).toBeInTheDocument();
  });

  it("affiche le nom complet dans l'attribut title", () => {
    const { file } = renderSelectedFile();

    expect(
      screen.getByText(file.name)
    ).toHaveAttribute("title", file.name);
  });

  it("affiche correctement un nom de fichier long", () => {
    const name =
      "application-monolithique-java-gestion-rendez-vous-version-finale.zip";

    renderSelectedFile({
      file: createZipFile(name),
    });

    expect(
      screen.getByText(name)
    ).toHaveAttribute("title", name);
  });

  it("affiche un nom contenant des accents et des espaces", () => {
    const name =
      "Gestion des rendez-vous été.zip";

    renderSelectedFile({
      file: createZipFile(name),
    });

    expect(
      screen.getByText(name)
    ).toBeInTheDocument();
  });

  it("affiche la confirmation de validation", () => {
    renderSelectedFile();

    expect(
      screen.getByText(
        "Extension et taille conformes"
      )
    ).toBeInTheDocument();
  });

  it("affiche le bouton de suppression", () => {
    renderSelectedFile();

    expect(
      screen.getByRole("button", {
        name: "Retirer le fichier sélectionné",
      })
    ).toBeInTheDocument();
  });
});

describe("SelectedFile - formatage de la taille", () => {
  it.each([
    [0, "0 octets"],
    [1, "1 octets"],
    [512, "512 octets"],
    [1023, "1023 octets"],
    [1024, "1.00 Ko"],
    [1536, "1.50 Ko"],
    [2048, "2.00 Ko"],
    [10240, "10.00 Ko"],
    [1024 * 1024 - 1, "1024.00 Ko"],
    [1024 * 1024, "1.00 Mo"],
    [1024 * 1024 * 1.5, "1.50 Mo"],
    [1024 * 1024 * 10, "10.00 Mo"],
    [MAX_UPLOAD_SIZE, "100.00 Mo"],
  ])(
    "formate %s octets en %s",
    (bytes, expected) => {
      renderSelectedFile({
        file: createZipFile(
          "project.zip",
          bytes
        ),
      });

      expect(
        screen.getByText(expected, {
          exact: true,
        })
      ).toBeInTheDocument();
    }
  );
});

describe("SelectedFile - suppression", () => {
  it("active le bouton par défaut", () => {
    renderSelectedFile();

    expect(
      screen.getByRole("button", {
        name: "Retirer le fichier sélectionné",
      })
    ).toBeEnabled();
  });

  it("utilise un bouton de type button", () => {
    renderSelectedFile();

    expect(
      screen.getByRole("button", {
        name: "Retirer le fichier sélectionné",
      })
    ).toHaveAttribute("type", "button");
  });

  it("affiche une infobulle sur le bouton", () => {
    renderSelectedFile();

    expect(
      screen.getByRole("button", {
        name: "Retirer le fichier sélectionné",
      })
    ).toHaveAttribute(
      "title",
      "Retirer le fichier"
    );
  });

  it("appelle onRemove lors du clic", async () => {
    const user = userEvent.setup();

    const { onRemove } = renderSelectedFile();

    await user.click(
      screen.getByRole("button", {
        name: "Retirer le fichier sélectionné",
      })
    );

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("délègue la suppression au composant parent", async () => {
    const user = userEvent.setup();

    const { file, onRemove } =
      renderSelectedFile();

    await user.click(
      screen.getByRole("button", {
        name: "Retirer le fichier sélectionné",
      })
    );

    expect(onRemove).toHaveBeenCalledTimes(1);

    expect(
      screen.getByText(file.name)
    ).toBeInTheDocument();
  });

  it("n'appelle pas onRemove au montage", () => {
    const { onRemove } = renderSelectedFile();

    expect(onRemove).not.toHaveBeenCalled();
  });
});

describe("SelectedFile - état désactivé", () => {
  it("désactive le bouton pendant l'importation", () => {
    renderSelectedFile({
      disabled: true,
    });

    expect(
      screen.getByRole("button", {
        name: "Retirer le fichier sélectionné",
      })
    ).toBeDisabled();
  });

  it("empêche la suppression lorsque désactivé", async () => {
    const user = userEvent.setup();

    const { onRemove } = renderSelectedFile({
      disabled: true,
    });

    await user.click(
      screen.getByRole("button", {
        name: "Retirer le fichier sélectionné",
      })
    );

    expect(onRemove).not.toHaveBeenCalled();
  });

  it("conserve les informations du fichier lorsque désactivé", () => {
    const { file } = renderSelectedFile({
      disabled: true,
    });

    expect(
      screen.getByText(file.name)
    ).toBeInTheDocument();

    expect(
      screen.getByText("2.00 Ko")
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "Extension et taille conformes"
      )
    ).toBeInTheDocument();
  });

  it("permet la suppression après réactivation", async () => {
    const user = userEvent.setup();

    const view = renderSelectedFile({
      disabled: true,
    });

    view.rerender(
      <SelectedFile
        file={view.file}
        onRemove={view.onRemove}
        disabled={false}
      />
    );

    const button = screen.getByRole("button", {
      name: "Retirer le fichier sélectionné",
    });

    expect(button).toBeEnabled();

    await user.click(button);

    expect(
      view.onRemove
    ).toHaveBeenCalledTimes(1);
  });
});

describe("SelectedFile - mise à jour", () => {
  it("actualise le nom lorsque le fichier change", () => {
    const view = renderSelectedFile();

    const secondFile =
      createZipFile("second-project.zip");

    view.rerender(
      <SelectedFile
        file={secondFile}
        onRemove={view.onRemove}
      />
    );

    expect(
      screen.queryByText(view.file.name)
    ).not.toBeInTheDocument();

    expect(
      screen.getByText(secondFile.name)
    ).toBeInTheDocument();
  });

  it("actualise la taille lorsque le fichier change", () => {
    const view = renderSelectedFile();

    view.rerender(
      <SelectedFile
        file={createZipFile(
          "second.zip",
          5 * 1024 * 1024
        )}
        onRemove={view.onRemove}
      />
    );

    expect(
      screen.queryByText("2.00 Ko")
    ).not.toBeInTheDocument();

    expect(
      screen.getByText("5.00 Mo")
    ).toBeInTheDocument();
  });

  it("disparaît lorsque le parent retire le fichier", () => {
    const view = renderSelectedFile();

    view.rerender(
      <SelectedFile
        file={null}
        onRemove={view.onRemove}
      />
    );

    expect(
      view.container
    ).toBeEmptyDOMElement();
  });
});

describe("SelectedFile - accessibilité clavier", () => {
  it("permet d'atteindre le bouton avec Tab", async () => {
    const user = userEvent.setup();

    renderSelectedFile();

    await user.tab();

    expect(
      screen.getByRole("button", {
        name: "Retirer le fichier sélectionné",
      })
    ).toHaveFocus();
  });

  it("permet la suppression avec Entrée", async () => {
    const user = userEvent.setup();

    const { onRemove } = renderSelectedFile();

    await user.tab();
    await user.keyboard("{Enter}");

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("permet la suppression avec Espace", async () => {
    const user = userEvent.setup();

    const { onRemove } = renderSelectedFile();

    await user.tab();
    await user.keyboard(" ");

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("ignore le bouton désactivé lors de la navigation clavier", async () => {
    const user = userEvent.setup();

    renderSelectedFile({
      disabled: true,
    });

    await user.tab();

    expect(
      screen.getByRole("button", {
        name: "Retirer le fichier sélectionné",
      })
    ).not.toHaveFocus();
  });
});