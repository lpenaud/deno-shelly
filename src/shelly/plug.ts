import { ShellyClient } from "./abstract.ts";

interface ShellySwitchSetResponse {
  was_on: boolean;
}

export interface ShellySwitchSetOptions {
  id: number;
  toggleAfter: number;
  tag: string;
}

export interface ShellySwitchToggleOptions {
  id: number;
}

export class PlugShellyClient extends ShellyClient {
  async switchSet(
    on: boolean,
    options: Partial<ShellySwitchSetOptions> = {},
  ): Promise<boolean> {
    const url = new URL("/rpc/Switch.Set", this.rootUrl);
    url.searchParams.set("id", `${options.id ?? 0}`);
    url.searchParams.set("on", on ? "true" : "false");
    if (options.tag) {
      url.searchParams.set("tag", options.tag);
    }
    if (options.toggleAfter) {
      url.searchParams.set("toggle_after", `${options.toggleAfter}`);
    }
    const res = await this.fetch(url);
    const body: ShellySwitchSetResponse = await res.json();
    return body.was_on;
  }

  async switchToggle(
    options: Partial<ShellySwitchToggleOptions> = {},
  ): Promise<boolean> {
    const url = new URL("/rpc/Switch.Toggle", this.rootUrl);
    url.searchParams.set("id", `${options.id ?? "0"}`);
    const res = await this.fetch(url);
    const body: ShellySwitchSetResponse = await res.json();
    return body.was_on;
  }
}