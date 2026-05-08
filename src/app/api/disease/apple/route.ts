import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Apple",
  cropKey: "apple",
  errorLabel: "apple disease",
});
