// Command parser and handlers for the Valonia system.
import { world, system } from "@minecraft/server";
import { CONFIG } from "./config.js";
import {
  getState, persist, getCountryByName, getCountryOfPlayer, createCountry,
  deleteCountry, joinCountry, leaveCountry, kickMember, setRole, getRole,
  canDo, powerOf, claimChunk, unclaimChunk, getClaimOwner, declareWar,
  makePeace, getWar, addTreasury, nameOf
} from "./world_state.js";
import { chunkKeyOf, isAdjacentToOwnClaim, canSiegeHere, progressSiege } from "./claims.js";

function send(player, msg) {
  player.sendMessage("§b[Valonia]§r " + msg);
}

function requireCountry(player) {
  const c = getCountryOfPlayer(player.id);
  if (!c) { send(player, "You are not part of a country. Use !country create <name> or !country join <name>."); return null; }
  return c;
}

const handlers = {
  help(player) {
    send(player, "Commands: !country create|join|leave|info|list|disband, !role <player> <role>, !kick <player>, " +
      "!claim, !unclaim, !map, !war declare <country>, !war peace, !siege, !pay <country> <amount>, !treasury");
  },

  country(player, args) {
    const sub = args[0] || "info";
    if (sub === "create") {
      if (!args[1]) return send(player, "Usage: !country create <name>");
      const c = createCountry(args.slice(1).join(" "), player.id, player.name);
      if (!c) return send(player, "Could not create the country (name taken, invalid length, or you already belong to one).");
      send(player, `Country §a${c.name}§r founded. You are the leader.`);
      return;
    }
    if (sub === "join") {
      if (!args[1]) return send(player, "Usage: !country join <name>");
      const name = args.slice(1).join(" ");
      if (joinCountry(name, player.id, player.name)) {
        send(player, `You joined §a${name}§r.`);
        const c = getCountryByName(name);
        const leader = c.leader === player.id ? null : world.getAllPlayers().find(p => p.id === c.leader);
        if (leader) leader.sendMessage(`§b[Valonia]§r ${player.name} joined your country.`);
      } else send(player, "Could not join that country (does not exist or you are already in one).");
      return;
    }
    if (sub === "leave") {
      send(player, leaveCountry(player.id) ? "You left your country." : "You are not in a country.");
      return;
    }
    if (sub === "list") {
      const countries = Object.values(getState().countries);
      send(player, countries.length ? "Countries: " + countries.map(c => `${c.name} (${1 + Object.keys(c.members).length})`).join(", ") : "No countries yet.");
      return;
    }
    if (sub === "disband") {
      const c = requireCountry(player);
      if (!c) return;
      if (c.leader !== player.id) return send(player, "Only the leader can disband.");
      deleteCountry(c.name);
      send(player, "Country disbanded.");
      return;
    }
    // info (default)
    const target = args[1] ? getCountryByName(args.slice(1).join(" ")) : requireCountry(player);
    if (!target) return send(player, "Country not found.");
    const members = Object.entries(target.members).map(([id, r]) => `${nameOf(id)} (${r})`);
    send(player, `§a${target.name}§r - leader: ${nameOf(target.leader)}, members: ${members.length ? members.join(", ") : "none"}, ` +
      `claims: ${target.claims.length}/${powerOf(target)}, treasury: ${target.treasury}`);
  },

  role(player, args) {
    const c = requireCountry(player);
    if (!c) return;
    if (!canDo(c, player.id, "role")) return send(player, "Only the leader can assign roles.");
    if (args.length < 2) return send(player, "Usage: !role <player> <officer|member>");
    const target = world.getAllPlayers().find(p => p.name.toLowerCase() === args[0].toLowerCase());
    if (!target) return send(player, "Player not found online.");
    if (!(target.id in c.members)) return send(player, "That player is not a member of your country.");
    if (setRole(c, target.id, args[1])) {
      send(player, `${target.name} is now ${args[1]}.`);
      target.sendMessage(`§b[Valonia]§r You are now ${args[1]} of ${c.name}.`);
    } else send(player, "Invalid role. Use officer or member.");
  },

  kick(player, args) {
    const c = requireCountry(player);
    if (!c) return;
    if (!canDo(c, player.id, "kick")) return send(player, "You lack permission to kick.");
    if (!args[0]) return send(player, "Usage: !kick <player>");
    const target = world.getAllPlayers().find(p => p.name.toLowerCase() === args[0].toLowerCase());
    if (!target || !(target.id in c.members)) return send(player, "That player is not a member of your country.");
    kickMember(c, target.id);
    send(player, `${target.name} was removed from ${c.name}.`);
    target.sendMessage(`§b[Valonia]§r You were removed from ${c.name}.`);
  },

  claim(player) {
    const c = requireCountry(player);
    if (!c) return;
    if (!canDo(c, player.id, "claim")) return send(player, "You lack permission to claim.");
    const chunk = chunkKeyOf(player.location);
    const owner = getClaimOwner(chunk.x, chunk.z);
    if (owner) return send(player, `This chunk is already claimed by ${owner.name}.`);
    if (!isAdjacentToOwnClaim(c, chunk)) return send(player, "Claims must touch your existing territory (or be your first claim).");
    if (claimChunk(c, chunk.x, chunk.z)) send(player, `Claimed chunk ${chunk.key}. (${c.claims.length}/${powerOf(c)})`);
    else send(player, "Claim failed: power limit reached. Recruit more members.");
  },

  unclaim(player) {
    const c = requireCountry(player);
    if (!c) return;
    if (!canDo(c, player.id, "unclaim")) return send(player, "You lack permission to unclaim.");
    const chunk = chunkKeyOf(player.location);
    if (unclaimChunk(c, chunk.x, chunk.z)) send(player, `Unclaimed chunk ${chunk.key}.`);
    else send(player, "Your country does not own this chunk.");
  },

  map(player) {
    const chunk = chunkKeyOf(player.location);
    const lines = [];
    for (let dz = -3; dz <= 3; dz++) {
      let row = "";
      for (let dx = -6; dx <= 6; dx++) {
        const owner = getClaimOwner(chunk.x + dx, chunk.z + dz);
        if (!owner) row += "§7.";
        else if (owner.name === (getCountryOfPlayer(player.id)?.name || "")) row += "§a#";
        else row += "§cX";
      }
      lines.push(row);
    }
    send(player, "Map (you: §a#§r, others: §cX§r, wild: §7.§r) center chunk " + chunk.key);
    for (const line of lines) player.sendMessage(" " + line);
  },

  war(player, args) {
    const c = requireCountry(player);
    if (!c) return;
    if (!canDo(c, player.id, "war")) return send(player, "Only the leader or officers can declare war.");
    const sub = args[0];
    if (sub === "declare") {
      if (!args[1]) return send(player, "Usage: !war declare <country>");
      const target = getCountryByName(args.slice(1).join(" "));
      if (!target) return send(player, "Country not found.");
      if (target.name === c.name) return send(player, "You cannot wage war on yourself.");
      if (declareWar(c.name, target.name)) {
        world.sendMessage(`§4[War]§r §a${c.name}§r has declared war on §a${target.name}§r!`);
      } else send(player, "You are already at war.");
      return;
    }
    if (sub === "peace") {
      if (makePeace(c.name)) world.sendMessage(`§2[Peace]§r §a${c.name}§r has made peace with its enemy.`);
      else send(player, "You are not at war.");
      return;
    }
    send(player, "Usage: !war declare <country> | !war peace");
  },

  siege(player) {
    const c = requireCountry(player);
    if (!c) return;
    if (!canDo(c, player.id, "siege")) return send(player, "You lack permission to siege.");
    const chunk = chunkKeyOf(player.location);
    if (!canSiegeHere(c, chunk)) return send(player, "You must be at war with this territory's owner and near your own claims.");
    const result = progressSiege(c, chunk);
    if (result.captured) {
      world.sendMessage(`§4[War]§r §a${c.name}§r captured a chunk of ${getWar(c.name)?.defender || "the enemy"} at ${chunk.key}!`);
    } else {
      send(player, `Siege progress: ${result.progress}/${result.needed}. Keep standing here.`);
    }
  },

  pay(player, args) {
    const c = requireCountry(player);
    if (!c) return;
    const amount = parseInt(args[1], 10);
    if (!args[0] || !Number.isFinite(amount) || amount <= 0) return send(player, "Usage: !pay <country> <amount>");
    const target = getCountryByName(args[0]);
    if (!target || target.name === c.name) return send(player, "Country not found.");
    if (c.treasury < amount) return send(player, "Not enough funds in the treasury.");
    addTreasury(c, -amount);
    addTreasury(target, amount);
    send(player, `Paid ${amount} to ${target.name}.`);
  },

  treasury(player) {
    const c = requireCountry(player);
    if (!c) return;
    send(player, `${c.name} treasury: ${c.treasury}. (Wars cost 5 per upkeep tick; bankruptcy ends the war.)`);
  }
};

export function initCommands() {
  world.beforeEvents.chatSend.subscribe((event) => {
    const message = event.message.trim();
    if (!message.startsWith(CONFIG.commandPrefix)) return;
    event.cancel = true;
    const player = event.sender;
    const parts = message.slice(CONFIG.commandPrefix.length).split(/\s+/).filter(Boolean);
    const cmd = (parts.shift() || "").toLowerCase();
    system.run(() => {
      try {
        const handler = handlers[cmd];
        if (handler) handler(player, parts);
        else send(player, "Unknown command. Try !help.");
      } catch (e) {
        send(player, "Command error: " + (e && e.message ? e.message : e));
      }
    });
  });
}
