import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Lemon",
  cropKey: "lemon",
  errorLabel: "lemon disease",
});
