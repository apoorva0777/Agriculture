import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Sugarcane",
  cropKey: "sugarcane",
  errorLabel: "sugarcane leaf disease",
});