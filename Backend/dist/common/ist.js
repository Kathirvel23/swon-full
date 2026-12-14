export const IST_OFFSET_MINUTES = 330;
export function istNow() {
    return new Date(Date.now() + IST_OFFSET_MINUTES * 60_000);
}
export function todayIst() {
    return istNow().toISOString().slice(0, 10);
}
export function minutesOfDayIst() {
    const ist = istNow();
    return ist.getUTCHours() * 60 + ist.getUTCMinutes();
}
export function isoDate(value) {
    return value.toISOString().slice(0, 10);
}
//# sourceMappingURL=ist.js.map