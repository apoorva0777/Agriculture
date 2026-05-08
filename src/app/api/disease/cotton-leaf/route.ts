import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Cotton",
  cropKey: "cotton",
  errorLabel: "cotton leaf disease",
});