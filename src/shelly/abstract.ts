import { isRequired } from "../utils.ts";

async function digestMessage(...values: string[]): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(values.join(":"));
  const hash = await crypto.subtle.digest("SHA-256", data);
  return new Uint8Array(hash)
    .toHex();
}

function makeCnonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return bytes.toHex();
}

export interface ShellyClientOptions {
  ip: string;
  user: string;
  password: string;
}

export abstract class ShellyClient {
  #rootUrl: URL;
  
  protected get rootUrl(): URL {
    return this.#rootUrl;
  }

  #headers: Headers;

  #user: string;

  #password: string;

  #cnonce: string;

  #digest: DigestAuthorization | null;

  constructor({ ip, password, user }: ShellyClientOptions) {
    isRequired(ip, "ip");
    this.#rootUrl = new URL(`http://${ip}/`);
    this.#headers = new Headers();
    this.#user = isRequired(user, "user");
    this.#password = isRequired(password, "password");
    this.#cnonce = makeCnonce();
    this.#digest = null;
  }

  async getStatus(): Promise<unknown> {
    const url = new URL("/rpc/Shelly.GetStatus", this.#rootUrl);
    const res = await this.fetch(url);
    return await res.json();
  }

  protected async fetch(url: URL): Promise<Response> {
    await this.#setAuthorization(url);
    let res: Response = await fetch(url, {
      headers: this.#headers,
    });
    if (res.status === 401) {
      this.#setDigest(res);
      await this.#setAuthorization(url);
      res = await fetch(url, {
        headers: this.#headers,
      });
    }
    if (!res.ok) {
      console.error(await res.text());
      throw new Error(`Unexpected ${res.status} - ${res.statusText}`);
    }
    return res;
  }

  async #setAuthorization(url: URL): Promise<void> {
    if (this.#digest === null) {
      return;
    }
    this.#headers.set(
      "Authorization",
      `Digest ${await this.#digest.next(url)}`,
    );
  }

  #setDigest(res: Response): void {
    const authenticate = isRequired(
      res.headers.get("WWW-Authenticate"),
      "WWW-Authenticate",
    );
    const [, realm] = isRequired(
      /realm="([\w-]+)"/.exec(authenticate),
      "realm",
    );
    const [, nonce] = isRequired(
      /nonce="([\w+,/]+=*)"/.exec(authenticate),
      "nonce",
    );
    const [, algorithm] = isRequired(
      /algorithm=(SHA-256)/.exec(authenticate),
      "algorithm",
    );
    this.#digest = new DigestAuthorization({
      algorithm,
      nonce,
      password: this.#password,
      realm,
      username: this.#user,
      cnonce: this.#cnonce,
    });
  }
}

interface DigestAuthorizationOptions {
  username: string;
  realm: string;
  password: string;
  nonce: string;
  algorithm: string;
  cnonce: string;
}

class DigestAuthorization {
  #username: string;

  #realm: string;

  #password: string;

  #nonce: string;

  #algorithm: string;

  #cnonce: string;

  #nc: number;

  constructor(
    { password, realm, username, nonce, algorithm, cnonce }:
      DigestAuthorizationOptions,
  ) {
    this.#username = isRequired(username, "username");
    this.#realm = isRequired(realm, "realm");
    this.#password = isRequired(password, "password");
    this.#nonce = isRequired(nonce, "nonce");
    this.#algorithm = isRequired(algorithm, "algorithm");
    this.#cnonce = isRequired(cnonce, "cnonce");
    this.#nc = 1;
  }

  async next(url: URL): Promise<string> {
    const uri = url.pathname + url.search;
    const [ha1, ha2] = await Promise.all([
      digestMessage(this.#username, this.#realm, this.#password),
      digestMessage("GET", uri),
    ]);
    const nc = this.#nc.toString(10).padStart(8, "0");
    const response = await digestMessage(
      ha1,
      this.#nonce,
      nc,
      this.#cnonce,
      "auth",
      ha2,
    );
    const digest = [
      `username="${this.#username}"`,
      `realm="${this.#realm}"`,
      `nonce="${this.#nonce}"`,
      `uri="${uri}"`,
      `algorithm=${this.#algorithm}`,
      `response="${response}"`,
      `qop=auth`,
      `nc=${nc}`,
      `cnonce="${this.#cnonce}"`,
    ];
    this.#nc++;
    return digest.join(", ");
  }

  reset() {
    this.#nc = 1;
  }
}
