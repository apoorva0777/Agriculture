import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Wheat",
  cropKey: "wheat",
  errorLabel: "wheat leaf disease",
});