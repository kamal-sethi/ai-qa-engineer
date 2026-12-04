import { runDiscovery } from "./discovery.service.js";

async function main(): Promise<void> {
  const targetUrl = process.argv[2];

  if (!targetUrl) {
    console.error(
      "Usage: npx tsx src/modules/discovery/discovery.cli.ts <staging-url>"
    );
    process.exit(1);
  }

  try {
    const result = await runDiscovery(targetUrl);
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(
      "Discovery failed:",
      error instanceof Error ? error.message : error
    );
    process.exit(1);
  }
}

void main();
