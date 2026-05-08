import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Maize",
  cropKey: "maize",
  errorLabel: "maize disease",
});