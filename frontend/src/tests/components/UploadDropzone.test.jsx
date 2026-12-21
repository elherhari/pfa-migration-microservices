import {
  describe,
  it,
  expect,
  vi,
} from "vitest";

import {
  render,
  screen,
  fireEvent,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import UploadDropzone from "../../components/upload/UploadDropzone";

import {
  createZipFile,
  createTextFile,
  createEmptyZip,
  createOversizedZip,
} from "../fixtures/uploadFixtures";

function renderDropzone(props = {}) {
  const onSelect = vi.fn();

  const view = render(
    <UploadDropzone
      onSelect={onSelect}
      {...props}
    />
  );

  const input = screen.getByLabelText(
    "Sélectionner une archive ZIP"
  );

  const button = screen.getByRole("button", {
    name: "Sélectionner un fichier",
  });

  const dropzone = view.container.querySelector(
    ".upload-dropzone"
  );

  return {
    ...view,
    onSelect,
    input,
    button,
    dropzone,
  };
}

describe("UploadDropzone - affichage", () => {
  it("affiche le titre principal", () => {
    renderDropzone();

    expect(
      screen.getByRole("heading", {
        name: "Glissez-déposez votre archive ZIP",
        level: 2,
      })
    ).toBeInTheDocument();
  });

  it("affiche les instructions de sélection", () => {
    renderDropzone();

    expect(
      screen.getByText(
        "ou sélectionnez un fichier sur votre ordinateur"
      )
    ).toBeInTheDocument();
  });

  it("affiche les contraintes de format et de taille", () => {
    renderDropzone();

    expect(
      screen.getByText(
        "Format ZIP uniquement · Maximum 100 Mo"
      )
    ).toBeInTheDocument();
  });

  it("affiche un bouton de sélection actif", () => {
    const { button } = renderDropzone();

    expect(button).toBeEnabled();
  });

  it("utilise un bouton de type button", () => {
    const { button } = renderDropzone();

    expect(button).toHaveAttribute(
      "type",
      "button"
    );
  });

  it("utilise un champ de type file", () => {
    const { input } = renderDropzone();

    expect(input).toHaveAttribute(
      "type",
      "file"
    );
  });

  it("limite la sélection aux archives ZIP", () => {
    const { input } = renderDropzone();

    expect(input).toHaveAttribute(
      "accept",
      ".zip,application/zip"
    );
  });

  it("masque le champ natif de sélection", () => {
    const { input } = renderDropzone();

    expect(input).toHaveAttribute("hidden");
    expect(input).not.toBeVisible();
  });

  it("ne permet pas la sélection multiple", () => {
    const { input } = renderDropzone();

    expect(input).not.toHaveAttribute(
      "multiple"
    );
  });
});

describe("UploadDropzone - sélection de fichiers", () => {
  it("ouvre le sélecteur de fichiers au clic", async () => {
    const user = userEvent.setup();

    const { input, button } = renderDropzone();

    const clickSpy = vi.spyOn(input, "click");

    await user.click(button);

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it("transmet le fichier ZIP sélectionné", async () => {
    const user = userEvent.setup();

    const { input, onSelect } = renderDropzone();

    const file = createZipFile();

    await user.upload(input, file);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(file);
  });

  it("transmet le premier fichier uniquement", () => {
    const { input, onSelect } = renderDropzone();

    const first = createZipFile("first.zip");
    const second = createZipFile("second.zip");

    fireEvent.change(input, {
      target: {
        files: [first, second],
      },
    });

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(first);
  });

  it("ignore une sélection vide", () => {
    const { input, onSelect } = renderDropzone();

    fireEvent.change(input, {
      target: {
        files: [],
      },
    });

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("réinitialise le champ après sélection", async () => {
    const user = userEvent.setup();

    const { input } = renderDropzone();

    await user.upload(input, createZipFile());

    expect(input.value).toBe("");
  });

  it("permet de sélectionner deux fois le même fichier", async () => {
    const user = userEvent.setup();

    const { input, onSelect } = renderDropzone();

    const file = createZipFile();

    await user.upload(input, file);
    await user.upload(input, file);

    expect(onSelect).toHaveBeenCalledTimes(2);

    expect(onSelect).toHaveBeenNthCalledWith(
      1,
      file
    );

    expect(onSelect).toHaveBeenNthCalledWith(
      2,
      file
    );
  });

  it("permet de sélectionner un autre fichier", async () => {
    const user = userEvent.setup();

    const { input, onSelect } = renderDropzone();

    const first = createZipFile("first.zip");
    const second = createZipFile("second.zip");

    await user.upload(input, first);
    await user.upload(input, second);

    expect(onSelect).toHaveBeenNthCalledWith(
      1,
      first
    );

    expect(onSelect).toHaveBeenNthCalledWith(
      2,
      second
    );
  });

  it.each([
    ["extension invalide", createTextFile],
    ["archive vide", createEmptyZip],
    ["archive trop volumineuse", createOversizedZip],
  ])(
    "délègue au hook la validation : %s",
    (_label, factory) => {
      const { input, onSelect } = renderDropzone();

      const file = factory();

      fireEvent.change(input, {
        target: {
          files: [file],
        },
      });

      expect(onSelect).toHaveBeenCalledWith(file);
    }
  );
});

describe("UploadDropzone - glisser-déposer", () => {
  it("n'est pas actif initialement", () => {
    const { dropzone } = renderDropzone();

    expect(dropzone).not.toHaveClass(
      "upload-dropzone-active"
    );
  });

  it("devient actif lors du dragEnter", () => {
    const { dropzone } = renderDropzone();

    fireEvent.dragEnter(dropzone);

    expect(dropzone).toHaveClass(
      "upload-dropzone-active"
    );
  });

  it("désactive la surbrillance lors du dragLeave", () => {
    const { dropzone } = renderDropzone();

    fireEvent.dragEnter(dropzone);
    fireEvent.dragLeave(dropzone);

    expect(dropzone).not.toHaveClass(
      "upload-dropzone-active"
    );
  });

  it("gère les événements imbriqués de glissement", () => {
    const { dropzone } = renderDropzone();

    fireEvent.dragEnter(dropzone);
    fireEvent.dragEnter(dropzone);

    fireEvent.dragLeave(dropzone);

    expect(dropzone).toHaveClass(
      "upload-dropzone-active"
    );

    fireEvent.dragLeave(dropzone);

    expect(dropzone).not.toHaveClass(
      "upload-dropzone-active"
    );
  });

  it("supporte un dragLeave supplémentaire", () => {
    const { dropzone } = renderDropzone();

    fireEvent.dragLeave(dropzone);
    fireEvent.dragEnter(dropzone);

    expect(dropzone).toHaveClass(
      "upload-dropzone-active"
    );

    fireEvent.dragLeave(dropzone);

    expect(dropzone).not.toHaveClass(
      "upload-dropzone-active"
    );
  });

  it("empêche le comportement par défaut du dragOver", () => {
    const { dropzone } = renderDropzone();

    const dispatched = fireEvent.dragOver(
      dropzone
    );

    expect(dispatched).toBe(false);
  });

  it("transmet un fichier déposé", () => {
    const { dropzone, onSelect } = renderDropzone();

    const file = createZipFile();

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [file],
      },
    });

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(file);
  });

  it("transmet uniquement le premier fichier déposé", () => {
    const { dropzone, onSelect } = renderDropzone();

    const first = createZipFile("first.zip");
    const second = createZipFile("second.zip");

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [first, second],
      },
    });

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(first);
  });

  it("ignore un dépôt sans fichier", () => {
    const { dropzone, onSelect } = renderDropzone();

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [],
      },
    });

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("retire la surbrillance après le dépôt", () => {
    const { dropzone } = renderDropzone();

    fireEvent.dragEnter(dropzone);

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [createZipFile()],
      },
    });

    expect(dropzone).not.toHaveClass(
      "upload-dropzone-active"
    );
  });

  it("réinitialise le compteur après le dépôt", () => {
    const { dropzone } = renderDropzone();

    fireEvent.dragEnter(dropzone);
    fireEvent.dragEnter(dropzone);

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [createZipFile()],
      },
    });

    fireEvent.dragEnter(dropzone);
    fireEvent.dragLeave(dropzone);

    expect(dropzone).not.toHaveClass(
      "upload-dropzone-active"
    );
  });

  it("délègue la validation des fichiers déposés", () => {
    const { dropzone, onSelect } = renderDropzone();

    const file = createTextFile();

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [file],
      },
    });

    expect(onSelect).toHaveBeenCalledWith(file);
  });
});

describe("UploadDropzone - état désactivé", () => {
  it("désactive le bouton", () => {
    const { button } = renderDropzone({
      disabled: true,
    });

    expect(button).toBeDisabled();
  });

  it("désactive le champ de sélection", () => {
    const { input } = renderDropzone({
      disabled: true,
    });

    expect(input).toBeDisabled();
  });

  it("applique la classe CSS désactivée", () => {
    const { dropzone } = renderDropzone({
      disabled: true,
    });

    expect(dropzone).toHaveClass(
      "upload-dropzone-disabled"
    );
  });

  it("n'ouvre pas le sélecteur au clic", async () => {
    const user = userEvent.setup();

    const { input, button } = renderDropzone({
      disabled: true,
    });

    const clickSpy = vi.spyOn(input, "click");

    await user.click(button);

    expect(clickSpy).not.toHaveBeenCalled();
  });

  it("ignore une sélection lorsque désactivé", () => {
    const { input, onSelect } = renderDropzone({
      disabled: true,
    });

    fireEvent.change(input, {
      target: {
        files: [createZipFile()],
      },
    });

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("ignore le dragEnter lorsque désactivé", () => {
    const { dropzone } = renderDropzone({
      disabled: true,
    });

    fireEvent.dragEnter(dropzone);

    expect(dropzone).not.toHaveClass(
      "upload-dropzone-active"
    );
  });

  it("ignore le dépôt lorsque désactivé", () => {
    const { dropzone, onSelect } = renderDropzone({
      disabled: true,
    });

    fireEvent.drop(dropzone, {
      dataTransfer: {
        files: [createZipFile()],
      },
    });

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("redevient utilisable après réactivation", async () => {
    const user = userEvent.setup();

    const view = renderDropzone({
      disabled: true,
    });

    view.rerender(
      <UploadDropzone
        onSelect={view.onSelect}
        disabled={false}
      />
    );

    expect(view.button).toBeEnabled();
    expect(view.input).toBeEnabled();

    expect(view.dropzone).not.toHaveClass(
      "upload-dropzone-disabled"
    );

    const file = createZipFile();

    await user.upload(view.input, file);

    expect(view.onSelect).toHaveBeenCalledWith(
      file
    );
  });
});

describe("UploadDropzone - accessibilité clavier", () => {
  it("permet d'atteindre le bouton avec Tab", async () => {
    const user = userEvent.setup();

    const { button } = renderDropzone();

    await user.tab();

    expect(button).toHaveFocus();
  });

  it("ouvre le sélecteur avec Entrée", async () => {
    const user = userEvent.setup();

    const { input } = renderDropzone();

    const clickSpy = vi.spyOn(input, "click");

    await user.tab();
    await user.keyboard("{Enter}");

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it("ouvre le sélecteur avec la touche Espace", async () => {
    const user = userEvent.setup();

    const { input } = renderDropzone();

    const clickSpy = vi.spyOn(input, "click");

    await user.tab();
    await user.keyboard(" ");

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it("ignore le bouton désactivé dans la navigation clavier", async () => {
    const user = userEvent.setup();

    const { button } = renderDropzone({
      disabled: true,
    });

    await user.tab();

    expect(button).not.toHaveFocus();
  });
});