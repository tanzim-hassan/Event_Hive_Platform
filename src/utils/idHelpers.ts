import AppError from "./AppError";

const MAX_INT = 2147483647;

const parseId = (raw: unknown): number => {
  const id = typeof raw === "string" && /^\d+$/.test(raw) ? Number(raw) : NaN;

  if (!Number.isSafeInteger(id) || id < 1 || id > MAX_INT) {
    throw new AppError(400, "Validation Error", [
      { field: "id", message: "Invalid id" },
    ]);
  }

  return id;
};

export const idHelpers = { parseId };
