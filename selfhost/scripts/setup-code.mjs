// Prints the one-time setup code that creates the first admin account at <site>/setup.
//   Docker Compose:  docker compose exec app node selfhost/scripts/setup-code.mjs
//   Kubernetes:      kubectl -n ea-hub exec deploy/ea-hub -c app -- node selfhost/scripts/setup-code.mjs
// The code only works while the site has no admin account.
import { setupCode } from "./lib.mjs";

const code = setupCode();
if (!code) {
  console.error("APP_ENCRYPTION_KEY is not set here: run this in the app container");
  process.exit(1);
}
console.log(code);
