/**
 * Google credentials for a Vercel deployment, which has no Application Default
 * Credentials. The deployment's own short-lived identity token is exchanged for a
 * service account token (workload identity federation), so no key is stored.
 * Server only.
 */
import { getVercelOidcToken } from "@vercel/oidc";
import { ExternalAccountClient, type GoogleAuthOptions } from "google-auth-library";

type Env = Record<string, string | undefined>;

/** `undefined` means "use Application Default Credentials", as on a developer machine. */
export function hostedGoogleAuth(env: Env = process.env): GoogleAuthOptions | undefined {
  const project = env.GCP_PROJECT_NUMBER;
  const account = env.GCP_SERVICE_ACCOUNT_EMAIL;
  const pool = env.GCP_WORKLOAD_IDENTITY_POOL_ID;
  const provider = env.GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID;
  const values = [project, account, pool, provider];
  if (values.every((value) => !value)) return undefined;
  // A half-configured deployment must fail clearly, not fall back to something else.
  if (values.some((value) => !value)) throw new Error("ai_not_configured");

  const authClient = ExternalAccountClient.fromJSON({
    type: "external_account",
    audience: `//iam.googleapis.com/projects/${project}/locations/global/workloadIdentityPools/${pool}/providers/${provider}`,
    subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
    token_url: "https://sts.googleapis.com/v1/token",
    service_account_impersonation_url: `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${account}:generateAccessToken`,
    subject_token_supplier: { getSubjectToken: () => getVercelOidcToken() },
  });
  if (!authClient) throw new Error("ai_not_configured");
  authClient.scopes = ["https://www.googleapis.com/auth/cloud-platform"];
  return { authClient };
}
