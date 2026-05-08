import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Tomato",
  cropKey: "tomato",
  errorLabel: "tomato disease",
});