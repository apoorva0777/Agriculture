import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Soyabean",
  cropKey: "soyabean",
  errorLabel: "soyabean disease",
});