# API Workbench (archived)

API Workbench was a Postman/Swagger-style HTTP client that used to ship alongside PDF Toolbox.
It is **abandoned**. A browser page cannot reliably call arbitrary APIs because of CORS, and none
of the workarounds (a local proxy, browser extensions, serving the page from the API's origin)
were acceptable for this project.

This folder keeps the code for reference only. It is **not** built, linted, type-checked, tested
or deployed. The site's build, lint, typecheck and test configuration all leave `archive/` out.

## Contents

| Path                                    | What it was                                               |
| --------------------------------------- | --------------------------------------------------------- |
| `app/`                                  | The app (was `apps/api-workbench/`)                       |
| `tests/e2e/api-workbench.spec.ts`       | Playwright tests (was `tests/e2e/`)                       |
| `tests/e2e/support/mock-api.mjs`        | Local mock HTTP API used by the tests and screenshots     |
| `tests/fixtures/openapi/`               | OpenAPI 3 / Swagger 2 fixtures                            |
| `docs/`                                 | README screenshots                                        |

## Getting a working copy

The archived files no longer build in place. The repository's npm dependencies no longer include
CodeMirror, `yaml` and `fake-indexeddb`, and the shared build tooling now builds only PDF
Toolbox. To run API Workbench again, check out the last commit where it was built and deployed:

```bash
git checkout 50eadd4f852a21196fae1398af4a2a083406faf2
npm ci && npm run dev -- api-workbench
```

That commit may also be tagged `api-workbench-final`.
