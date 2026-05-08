import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Rice",
  cropKey: "rice",
  errorLabel: "rice disease",
});