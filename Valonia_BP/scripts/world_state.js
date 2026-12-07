// Core world state: countries, members, roles, claims, wars, treasury.
import { loadJSON, saveJSON } from "./store.js";
import { CONFIG, ROLES, STARTING_COUNTRIES } from "./config.js";

const STATE_KEY = "state";

let state = null;

function blankState() {
  return {
    countries: {},   // name -> { name, leader, members: {playerId: role}, treasury, claims: ["x,z"], power }
    claims: {},      // "x,z" -> country name
    wars: {},        // attackerName -> { defender, startTick, sieges: {"x,z": progress} }
    playerIdToName: {}
  };
}

export function getState() {
  if (!state) {
    state = loadJSON(STATE_KEY, blankState());
    for (const seed of STARTING_COUNTRIES) {
      if (!state.countries[seed.name] && seed.leader) {
        state.countries[seed.name] = {
          name: seed.name,
          leader: seed.leader,
          members: {},
          treasury: CONFIG.startingTreasury,
          claims: []
        };
      }
    }
    persist();
  }
  return state;
}

export function persist() {
  saveJSON(STATE_KEY, state);
}

export function getCountryByName(name) {
  const s = getState();
  const key = Object.keys(s.countries).find(k => k.toLowerCase() === name.toLowerCase());
  return key ? s.countries[key] : null;
}

export function getCountryOfPlayer(playerId) {
  const s = getState();
  for (const c of Object.values(s.countries)) {
    if (c.leader === playerId || (c.members && c.members[playerId])) return c;
  }
  return null;
}

export function createCountry(name, leaderId, leaderName) {
  const s = getState();
  if (name.length < CONFIG.minCountryNameLength || name.length > CONFIG.maxCountryNameLength) return null;
  if (getCountryByName(name)) return null;
  if (getCountryOfPlayer(leaderId)) return null;
  const country = {
    name,
    leader: leaderId,
    members: {},
    treasury: CONFIG.startingTreasury,
    claims: []
  };
  s.countries[name] = country;
  s.playerIdToName[leaderId] = leaderName;
  persist();
  return country;
}

export function deleteCountry(name) {
  const s = getState();
  const c = getCountryByName(name);
  if (!c) return false;
  for (const chunk of c.claims) delete s.claims[chunk];
  for (const attacker of Object.keys(s.wars)) {
    if (attacker === c.name || s.wars[attacker].defender === c.name) delete s.wars[attacker];
  }
  delete s.countries[c.name];
  persist();
  return true;
}

export function joinCountry(countryName, playerId, playerName) {
  const s = getState();
  const c = getCountryByName(countryName);
  if (!c) return false;
  if (c.leader === playerId || c.members[playerId]) return false;
  c.members[playerId] = "member";
  s.playerIdToName[playerId] = playerName;
  persist();
  return true;
}

export function leaveCountry(playerId) {
  const s = getState();
  const c = getCountryOfPlayer(playerId);
  if (!c) return false;
  if (c.leader === playerId) {
    // transfer leadership or disband
    const ids = Object.keys(c.members);
    if (ids.length === 0) return deleteCountry(c.name);
    c.leader = ids[0];
    delete c.members[ids[0]];
  } else {
    delete c.members[playerId];
  }
  persist();
  return true;
}

export function kickMember(country, playerId) {
  if (!country.members[playerId]) return false;
  delete country.members[playerId];
  persist();
  return true;
}

export function setRole(country, playerId, role) {
  if (!ROLES[role] || !(playerId in country.members)) return false;
  country.members[playerId] = role;
  persist();
  return true;
}

export function getRole(country, playerId) {
  if (country.leader === playerId) return "leader";
  return country.members[playerId] || null;
}

export function canDo(country, playerId, action) {
  const role = getRole(country, playerId);
  if (!role) return false;
  return ROLES[role].can.includes(action);
}

export function powerOf(country) {
  return CONFIG.basePower + Object.keys(country.members).length * CONFIG.powerPerMember;
}

export function claimChunk(country, x, z) {
  const s = getState();
  const key = x + "," + z;
  if (s.claims[key]) return false;
  if (country.claims.length >= powerOf(country)) return false;
  s.claims[key] = country.name;
  country.claims.push(key);
  persist();
  return true;
}

export function unclaimChunk(country, x, z) {
  const s = getState();
  const key = x + "," + z;
  if (s.claims[key] !== country.name) return false;
  delete s.claims[key];
  country.claims = country.claims.filter(k => k !== key);
  persist();
  return true;
}

export function getClaimOwner(x, z) {
  const s = getState();
  const owner = s.claims[x + "," + z];
  return owner ? s.countries[owner] : null;
}

export function declareWar(attackerName, defenderName) {
  const s = getState();
  if (s.wars[attackerName]) return false;
  if (!getCountryByName(defenderName)) return false;
  s.wars[attackerName] = { defender: defenderName, startTick: Date.now(), sieges: {} };
  persist();
  return true;
}

export function makePeace(attackerName) {
  const s = getState();
  if (!s.wars[attackerName]) return false;
  delete s.wars[attackerName];
  persist();
  return true;
}

export function getWar(attackerName) {
  return getState().wars[attackerName] || null;
}

export function addTreasury(country, amount) {
  country.treasury = Math.max(0, country.treasury + amount);
  persist();
}

export function nameOf(playerId) {
  return getState().playerIdToName[playerId] || playerId;
}
