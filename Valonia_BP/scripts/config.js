// Valonia configuration: roles, balancing values and starting data.
// Edit this file to tune the world without touching the logic modules.

export const ROLES = {
  leader: { weight: 3, can: ["kick", "role", "war", "claim", "unclaim", "siege", "peace"] },
  officer: { weight: 2, can: ["claim", "unclaim", "siege", "kick"] },
  member: { weight: 1, can: [] }
};

export const CONFIG = {
  commandPrefix: "!",
  powerPerMember: 4,          // each member adds this many claim slots
  basePower: 2,               // a country always has at least this many slots
  maxCountryNameLength: 24,
  minCountryNameLength: 3,
  siegeRangeChunks: 1,        // enemy claim must be within N chunks of your claim to siege
  startingTreasury: 100       // civil funds a new country begins with
};

// Countries that exist when the world starts. Leave empty for a blank world.
// Example: [{ "name": "Valonia", "leader": "Steve" }]
export const STARTING_COUNTRIES = [];
