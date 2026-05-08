import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Barley",
  cropKey: "barley",
  errorLabel: "barley leaf disease",
});