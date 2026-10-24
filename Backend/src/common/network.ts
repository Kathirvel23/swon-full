import { setDefaultResultOrder } from 'node:dns';

/**
 * Pin this process's DNS resolution to IPv4-first.
 *
 * MSG91 publishes AAAA records (it sits behind Cloudflare) and Node's default
 * resolver order is "verbatim", which tries IPv6 first. The account's MSG91
 * API-Security allow-list covers our IPv4 egress only, so a provider call made
 * over IPv6 is answered with
 *   {"type":"error","code":"418","message":"AuthenticationFailure"}
 * which is indistinguishable from a bad access-token at the API surface.
 * Observed on the production host: IPv6 egress 2a02:4780:5e:4c76::1 -> 418,
 * IPv4 egress 201.18.212.164 -> 701 ("invalid access-token") for the same call.
 *
 * Selecting IPv4-first keeps provider traffic on the allow-listed egress no
 * matter how the host is dual-stacked. Idempotent; called once at bootstrap.
 */
export function preferIpv4(): void {
  setDefaultResultOrder('ipv4first');
}
