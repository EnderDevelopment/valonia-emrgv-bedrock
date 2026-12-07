// Claim and war helpers: chunk math, siege progress, war upkeep.
import { CONFIG } from "./config.js";
import { getState, getClaimOwner, getWar, powerOf, persist, addTreasury } from "./world_state.js";

export function chunkKeyOf(location) {
  const x = Math.floor(location.x / 16);
  const z = Math.floor(location.z / 16);
  return { x, z, key: x + "," + z };
}

export function chunkDistance(a, b) {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
}

export function isAdjacentToOwnClaim(country, chunk) {
  for (const key of country.claims) {
    const [x, z] = key.split(",").map(Number);
    if (chunkDistance({ x, z }, chunk) <= 1) return true;
  }
  return country.claims.length === 0;
}

export function canSiegeHere(attackerCountry, chunk) {
  const owner = getClaimOwner(chunk.x, chunk.z);
  if (!owner || owner.name === attackerCountry.name) return false;
  const war = getWar(attackerCountry.name);
  if (!war || war.defender !== owner.name) return false;
  for (const key of attackerCountry.claims) {
    const [x, z] = key.split(",").map(Number);
    if (chunkDistance({ x, z }, chunk) <= CONFIG.siegeRangeChunks) return true;
  }
  return false;
}

export function progressSiege(attackerCountry, chunk) {
  const s = getState();
  const war = getWar(attackerCountry.name);
  if (!war) return null;
  const key = chunk.key;
  war.sieges[key] = (war.sieges[key] || 0) + 1;
  const needed = Math.max(3, powerOf(getClaimOwner(chunk.x, chunk.z)) - powerOf(attackerCountry) + 3);
  if (war.sieges[key] >= needed) {
    // capture the chunk
    const owner = getClaimOwner(chunk.x, chunk.z);
    delete s.claims[key];
    owner.claims = owner.claims.filter(k => k !== key);
    s.claims[key] = attackerCountry.name;
    attackerCountry.claims.push(key);
    delete war.sieges[key];
    persist();
    return { captured: true, needed };
  }
  persist();
  return { captured: false, needed, progress: war.sieges[key] };
}

// Periodic war upkeep: wars cost treasury; a bankrupt country forfeits the war.
export function tickWarUpkeep() {
  const s = getState();
  for (const [attackerName, war] of Object.entries(s.wars)) {
    const attacker = s.countries[attackerName];
    if (!attacker) { delete s.wars[attackerName]; continue; }
    addTreasury(attacker, -5);
    if (attacker.treasury <= 0) {
      delete s.wars[attackerName];
      continue;
    }
    const defender = s.countries[war.defender];
    if (!defender) delete s.wars[attackerName];
  }
  persist();
}
