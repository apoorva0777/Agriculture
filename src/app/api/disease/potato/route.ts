import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Potato",
  cropKey: "potato",
  errorLabel: "potato disease",
});