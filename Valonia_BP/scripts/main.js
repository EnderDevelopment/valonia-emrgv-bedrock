// Valonia entry point: initializes commands and periodic world simulation.
import { system } from "@minecraft/server";
import { initCommands } from "./commands.js";
import { tickWarUpkeep } from "./claims.js";

const UPKEEP_INTERVAL_TICKS = 1200; // every 60 seconds

system.run(() => {
  initCommands();
});

let counter = 0;
system.runInterval(() => {
  counter++;
  if (counter % (UPKEEP_INTERVAL_TICKS / 20) === 0) tickWarUpkeep();
}, 20);
