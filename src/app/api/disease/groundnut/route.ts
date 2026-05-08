import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Groundnut",
  cropKey: "groundnut",
  errorLabel: "groundnut leaf disease",
});