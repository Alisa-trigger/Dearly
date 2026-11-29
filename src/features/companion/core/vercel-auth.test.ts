import { describe, expect, it } from "vitest";
import { hostedGoogleAuth } from "./vercel-auth";

const complete = {
  GCP_PROJECT_NUMBER: "123456",
  GCP_SERVICE_ACCOUNT_EMAIL: "app@example.iam.gserviceaccount.com",
  GCP_WORKLOAD_IDENTITY_POOL_ID: "vercel",
  GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID: "vercel",
};

describe("hosted Google credentials", () => {
  it("leaves local development on Application Default Credentials", () => {
    expect(hostedGoogleAuth({})).toBeUndefined();
  });

  it("builds a keyless client when the deployment is configured", () => {
    expect(hostedGoogleAuth(complete)?.authClient).toBeDefined();
  });

  it("refuses a half-configured deployment", () => {
    for (const name of Object.keys(complete)) {
      expect(() => hostedGoogleAuth({ ...complete, [name]: "" })).toThrow("ai_not_configured");
    }
  });
});
