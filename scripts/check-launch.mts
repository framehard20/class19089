import { launchBlockers } from "../src/content/site.ts";

const blockers = launchBlockers();
if (blockers.length > 0) {
  console.log("Falta antes de abrir la venta:");
  for (const blocker of blockers) console.log(`  - ${blocker}`);
  process.exit(1);
}
console.log("Todo listo para vender.");
