export const PROJECT_ID =
  "12345678-1234-4abc-8def-123456789abc";

export const PREVIOUS_PROJECT_ID =
  "87654321-4321-4def-8abc-987654321abc";

export const STORAGE_KEY =
  "microshift:currentProjectId";

export const MAX_UPLOAD_SIZE =
  100 * 1024 * 1024;

export function createZipFile(
  name = "gestion-rdv.zip",
  size = 2048
) {
  const file = new File(
    ["PK-test-content"],
    name,
    { type: "application/zip" }
  );

  Object.defineProperty(file, "size", {
    value: size,
    configurable: true,
  });

  return file;
}

export function createTextFile() {
  return new File(
    ["Documentation de test"],
    "readme.txt",
    { type: "text/plain" }
  );
}

export function createEmptyZip() {
  return new File(
    [],
    "empty.zip",
    { type: "application/zip" }
  );
}

export function createOversizedZip() {
  return createZipFile(
    "oversized.zip",
    MAX_UPLOAD_SIZE + 1
  );
}

export function createUploadResult(
  overrides = {}
) {
  return {
    projectId: PROJECT_ID,
    originalFilename: "gestion-rdv.zip",
    totalEntries: 104,
    javaFileCount: 42,

    javaFiles: Array.from(
      { length: 42 },
      (_, index) =>
        `src/main/java/com/example/Class${index + 1}.java`
    ),

    ...overrides,
  };
}

export function createNoJavaResult(
  overrides = {}
) {
  return createUploadResult({
    originalFilename: "documentation.zip",
    totalEntries: 47,
    javaFileCount: 0,
    javaFiles: [],
    ...overrides,
  });
}

export function createDeferred() {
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