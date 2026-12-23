/** Notes when the run started, so teardown can also remove untitled drafts a failed test left behind. */
export default function setup() {
  process.env.E2E_STARTED_AT = new Date().toISOString();
}
