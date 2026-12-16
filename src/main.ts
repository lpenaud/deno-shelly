import { isRequired } from "./utils.ts";
import { PlugShellyClient } from "./shelly/index.ts";

async function main(): Promise<number> {
  const [ip, user, password] = ["SHELLY_IP", "SHELLY_USER", "SHELLY_PASS"]
    .map(name => isRequired(Deno.env.get(name), name));
  const client = new PlugShellyClient({ ip, user, password });
  console.log(await client.getStatus());
  mainloop:
  for (;;) {
    const command = prompt("command:");
    switch (command) {
      case "s":
      case "switch": {
        const on = confirm("on?");
        const toggleAfter = parseInt(prompt("toggle after:") as string);
        const wasOn = await client.switchSet(on, {
          toggleAfter: isNaN(toggleAfter) ? undefined : toggleAfter,
        });
        console.log("wasOn:", wasOn);
        break;
      }

      case "t":
      case "toggle": {
        const wasOn = await client.switchToggle();
        console.log(wasOn);
        break;
      }

      default:
        console.log("Bye!");
        break mainloop;
    }
  }
  return 0;
}

if (import.meta.main) {
  Deno.exit(await main());
}
