import { setDefaultResultOrder } from 'node:dns';
export function preferIpv4() {
    setDefaultResultOrder('ipv4first');
}
//# sourceMappingURL=network.js.map