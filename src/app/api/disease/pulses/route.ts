import { createDiseasePostHandler } from "../shared";

export const POST = createDiseasePostHandler({
  cropDisplay: "Pulses",
  cropKey: "pulses",
  errorLabel: "pulses disease",
});