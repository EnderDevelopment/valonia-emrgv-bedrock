# Valonia: Geopolitical World System (Minecraft Bedrock Add-on)

Valonia is a Minecraft Bedrock Edition behavior pack that adds a geopolitical, military and civil world system driven entirely by the Script API. Players can found countries, recruit members, assign roles and permissions, claim territory chunk by chunk, declare wars on rival nations, besiege and capture enemy claims, and manage a shared civil treasury with payments and war upkeep costs. All data is persisted in the world, so countries, borders, wars and economies survive between sessions. The whole system is modular, configurable and lightweight, making it suitable for survival and roleplay multiplayer servers.

## Install

1. Download the `.mcaddon` package (or the `Valonia_BP` folder) from the GitHub repository or the EnderDevelopment marketplace page.
2. Open the `.mcaddon` file with Minecraft Bedrock Edition to import it, or copy the `Valonia_BP` folder into your `development_behavior_packs` directory.
3. In your world settings, activate the behavior pack "Valonia - Geopolitical World" for the target world.
4. The pack uses the `@minecraft/server` Script API (version 2.9.0) — no experimental toggles are required on versions that include it (manifest targets engine 1.26.40+, designed with Bedrock v1.26.62 on PS4 in mind).
5. (Optional) Open `Valonia_BP/scripts/config.js` to adjust balancing values, the command prefix and starting countries before launching the world.

## Use

All commands are typed in chat with the prefix `!`:

1. **Found a country:** `!country create <name>` — you become its leader. Or join one with `!country join <name>`.
2. **Manage membership:** `!country list`, `!country info [name]`, `!country leave`, `!country disband` (leader only), `!kick <player>` and `!role <player> <officer|member>` to grant permissions.
3. **Claim territory:** stand in the chunk you want and run `!claim`. Claims must be adjacent to your territory and are limited by your country's power (base slots plus slots per member). Release land with `!unclaim`. View surrounding territory with `!map`.
4. **Wage war:** `!war declare <country>` (leader or officer). While at war, stand in an enemy claim near your own borders and repeat `!siege` to build siege progress; when progress is complete the chunk is captured. End conflicts with `!war peace`.
5. **Economy:** each country starts with a treasury (wars cost upkeep per minute; a bankrupt country forfeits the war). Check funds with `!treasury` and transfer to another country with `!pay <country> <amount>`.
6. **Help:** run `!help` in game for the full command list.

## Configuration

All balancing values live in `Valonia_BP/scripts/config.js`: power per member, base power, country name length limits, siege range, starting treasury, command prefix and optionally starting countries seeded when the world first loads.

## Notes

- All state (countries, members, roles, claims, wars, treasuries) is stored in world dynamic properties.
- No resource pack is included; the add-on is purely behavioral and uses chat commands, so it works on any world without visual changes.
- Chat command parsing and siege progression run through the Script API; behavior was not verified inside a live Minecraft session.

---

More Minecraft Bedrock add-on projects by EnderDevelopment: https://github.com/EnderDevelopment

Project page: https://dash.enderdevelopment.com/community/d0bac912-439e-489a-8bbc-dacf00c2796e?utm_source=github&utm_medium=readme&utm_campaign=auto_publish&utm_content=d0bac912-439e-489a-8bbc-dacf00c2796e
