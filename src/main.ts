import { someUndefined } from "./utils.ts";
import { PlugShellyClient } from "./shelly/index.ts";

async function main(): Promise<number> {
  const {
    SHELLY_IP: ip,
    SHELLY_USER: user,
    SHELLY_PASS: password,
  } = Deno.env.toObject();
  if (someUndefined(ip, user, password)) {
    console.error(`Missing one of required env variable
  - SHELLY_IP: ${ip}
  - SHELLY_USER: ${user}
  - SHELLY_PASS: ${password}
`);
    return 1;
  }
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
