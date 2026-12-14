export function computeWorkerCompletePct(i) {
    let pct = 0;
    if (i.fullName && i.fullName.trim().length >= 2)
        pct += 25;
    if (i.photoStorageKey)
        pct += 15;
    if (i.areaId)
        pct += 15;
    if (i.skillsCount >= 1)
        pct += 20;
    if (i.availabilityCount >= 1)
        pct += 15;
    if (i.bio && i.bio.trim().length > 0)
        pct += 5;
    if (i.experienceYears != null)
        pct += 5;
    return Math.min(100, pct);
}
export function computeEmployerCompletePct(i) {
    let pct = 0;
    if (i.orgName && i.orgName.trim().length >= 2)
        pct += 12;
    if (i.contactName && i.contactName.trim().length >= 2)
        pct += 8;
    if (i.city && i.city.trim().length >= 2)
        pct += 8;
    if (i.areaId)
        pct += 10;
    if (i.addressLine && i.addressLine.trim().length >= 3)
        pct += 4;
    if (i.orgType)
        pct += 3;
    if (i.msmeStatus === 'VERIFIED')
        pct += 25;
    if (i.kycStatus === 'VERIFIED')
        pct += 30;
    return Math.min(100, pct);
}
//# sourceMappingURL=completeness.js.map