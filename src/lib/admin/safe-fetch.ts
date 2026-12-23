import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

// Fetching a URL someone pasted is how servers get tricked into reading their
// own internal network (SSRF). Every hop, redirects included, must resolve to
// a public address. Only the signed-in admin can trigger this, but it still
// refuses private, loopback and link-local addresses.

const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  blocked.addSubnet(network, prefix, "ipv6");
}

export function isPublicAddress(address: string): boolean {
  const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return isPublicAddress(mapped[1]);
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  if (family === 6) return !blocked.check(address, "ipv6");
  return false;
}

async function assertPublicUrl(url: URL): Promise<void> {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Only http and https links work.");
  if (url.username || url.password) throw new Error("Links with a username or password aren't allowed.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true })).map((entry) => entry.address);
  if (addresses.length === 0 || !addresses.every(isPublicAddress)) {
    throw new Error("That address isn't on the public internet.");
  }
}

/** fetch() for untrusted URLs: public hosts only, at most 3 redirects, a time limit and a size limit. */
export async function safeFetch(
  input: string,
  { maxBytes, timeoutMs = 6000, accept }: { maxBytes: number; timeoutMs?: number; accept: string },
): Promise<{ url: URL; contentType: string; body: Buffer }> {
  let url = new URL(input);
  const signal = AbortSignal.timeout(timeoutMs);
  for (let hop = 0; hop <= 3; hop++) {
    await assertPublicUrl(url);
    const response = await fetch(url, {
      redirect: "manual",
      signal,
      headers: { Accept: accept, "User-Agent": "Mozilla/5.0 (compatible; PoesitorLinkPreview/1.0)" },
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new Error("The link redirected nowhere.");
      url = new URL(location, url);
      continue;
    }
    if (!response.ok || !response.body) throw new Error(`The site answered ${response.status}.`);

    const declared = Number(response.headers.get("content-length") ?? 0);
    if (declared > maxBytes) throw new Error("That page is too large to read.");
    const chunks: Uint8Array[] = [];
    let total = 0;
    const reader = response.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }
    return {
      url,
      contentType: (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase(),
      body: Buffer.concat(chunks),
    };
  }
  throw new Error("The link redirected too many times.");
}
