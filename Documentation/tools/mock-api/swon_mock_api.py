"""
Mock SWON API — visual-verification harness only.

Purpose: render authenticated screens in a static web export so their LAYOUT can
be inspected. It is NOT the application, NOT production data, and it changes no
app code: the build is simply pointed at this origin via EXPO_PUBLIC_API_URL.

Responses mirror the DTOs in `Mobile App/src/api/*`, wrapped in the { data }
envelope that `src/api/client.ts` unwraps exactly once.
"""
import json
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

PORT = 8799

TOKENS = {
    "accessToken": "mock-access-token",
    "refreshToken": "mock-refresh-token",
    "tokenType": "Bearer",
    "expiresInSec": 3600,
}

ACCOUNT = {
    "publicId": "acc_mock_worker",
    "role": "worker",
    "phoneMasked": "+91 ****** 0711",
    "status": "ACTIVE",
    "isNewAccount": False,
    "profileCompletePct": 78,
}

WORKER_PROFILE = {
    "publicId": "wp_mock",
    "fullName": "Karthik Subramani",
    "photoUrl": None,
    "city": "Coimbatore",
    "area": {"publicId": "area_gandhipuram", "name": "Gandhipuram"},
    "bio": "Mason with 6 years on residential and commercial sites.",
    "experienceYears": 6,
    "openToWork": True,
    "workType": "DAILY",
    "skills": [
        {"skillId": "sk_mason", "name": "Mason", "yearsHint": 6},
        {"skillId": "sk_tiling", "name": "Tile work", "yearsHint": 3},
    ],
    "avgRatingMilli": 4700,
    "ratingsCount": 12,
    "jobsDoneCount": 18,
    "profileCompletePct": 78,
    "kycBadge": True,
    "availability": [],
}

STATE = {"host": False}

# Hirer verification fixture: KYC with the review team, MSME rejected once so the
# screen shows both the "under review" and "action needed" tones.
VERIFICATION = {
    "employerProfilePublicId": "ep_mock_host",
    "orgName": "Sri Balaji Builders",
    "checks": [
        {"kind": "KYC", "status": "UNDER_REVIEW", "reference": "XXXXX1234F",
         "rejectionReason": None, "submittedAt": "2026-11-17T09:00:00.000Z",
         "decidedAt": None, "publicId": "kyc_mock_1"},
        {"kind": "MSME", "status": "REJECTED", "reference": None,
         "rejectionReason": "Udyam number did not match the firm name on the certificate",
         "submittedAt": "2026-11-16T09:00:00.000Z", "decidedAt": "2026-11-17T04:00:00.000Z",
         "publicId": "ev_mock_1"},
    ],
    "canHire": False,
    "blockedBy": ["KYC", "MSME"],
    "verificationStatus": "UNVERIFIED",
}

HOST_ME = {
    "account": {"publicId": "acc_mock_host", "role": "employer",
                "phoneMasked": "+91 ****** 0002", "status": "ACTIVE"},
    "workerProfile": None,
    "org": {"publicId": "org_mock", "orgName": "Sri Balaji Builders", "orgType": "FIRM",
            "completenessPct": 84, "kycBadge": True, "avgRatingMilli": 4300,
            "ratingsCount": 26, "city": "Coimbatore",
            "contactName": "Ramesh Kumar", "addressLine": "14, Cross Cut Road",
            "verificationStatus": "VERIFIED",
            "area": {"publicId": "area_cbe_gandhipuram", "name": "Gandhipuram"}},
    "notificationPrefs": {"pushEnabled": True, "smsEnabled": True, "quietHours": None},
}

ME = {
    "account": {
        "publicId": ACCOUNT["publicId"],
        "role": "worker",
        "phoneMasked": ACCOUNT["phoneMasked"],
        "status": "ACTIVE",
    },
    "workerProfile": WORKER_PROFILE,
    "org": None,
    "notificationPrefs": {"pushEnabled": True, "smsEnabled": True, "quietHours": None},
}


AREA_IDS = {
    "Gandhipuram": "area_cbe_gandhipuram",
    "Peelamedu": "area_cbe_peelamedu",
    "R.S. Puram": "area_cbe_rs_puram",
    "Singanallur": "area_cbe_singanallur",
    "Ganapathy": "area_cbe_ganapathy",
    "Race Course": "area_cbe_race_course",
}


def job(pid, title, cat, area, pay, paytype, seats, hired, dist, days, employer):
    return {
        "publicId": pid,
        "title": title,
        "description": "Site work with a supervisor on site.",
        "status": "HIRING",
        "category": {"publicId": f"cat_{cat.lower()}", "code": cat.upper(), "name": cat},
        "city": "Coimbatore",
        "area": {"publicId": AREA_IDS.get(area, "area_cbe_gandhipuram"), "name": area},
        "addressLine": f"{area}, Coimbatore",
        "coordinatesAvailable": True,
        "startsOn": "2026-11-05",
        "endsOn": f"2026-11-{4 + days:02d}",
        "dayStartTime": "08:00",
        "dayEndTime": "17:00",
        "workDays": [
            {"date": f"2026-11-{5 + i:02d}", "startTime": "08:00", "endTime": "17:00"}
            for i in range(days)
        ],
        "payType": paytype,
        "payAmountPaise": pay,
        "payLabel": f"₹{pay // 100:,} / day",
        "headcountRequired": seats,
        "hiredCount": hired,
        "applicationCount": 9,
        "minExperienceYears": 2,
        "requirementsNote": None,
        "skills": [{"skillId": "sk_mason", "name": "Mason"}],
        "welfare": [{"code": "MEAL_ONE", "label": "One meal", "note": None}],
        "employer": {
            "publicId": "org_1",
            "orgName": employer,
            "orgType": "FIRM",
            "avgRatingMilli": 4300,
            "ratingsCount": 26,
            "kycBadge": True,
        },
        "publishedAt": "2026-11-01T09:00:00.000Z",
        "cancelReason": None,
        "viewerState": {"applied": False, "hasCrewSeat": False, "isOwner": False},
        "distanceKm": dist,
        "viewerBadges": {"matchesSkills": True, "experienceOk": True, "kycOk": True},
        "createdAt": "2026-11-01T09:00:00.000Z",
        "days": days,
    }


JOBS = [
    job("job_1", "Mason for 3-day site work", "Construction", "Gandhipuram",
        75000, "DAY", 6, 4, 2.4, 3, "Sri Balaji Builders"),
    job("job_2", "Event setup crew", "Events", "Peelamedu",
        95000, "DAY", 12, 5, 5.1, 1, "Coimbatore Expo Services"),
    job("job_3", "Warehouse loading", "Delivery", "Singanallur",
        62050, "DAY", 8, 8, 7.8, 2, "Kovai Logistics"),
    # two more in Gandhipuram so the sheet shows a real cluster bubble
    job("job_4", "Site cleaning crew", "Cleaning", "Gandhipuram",
        68000, "DAY", 4, 1, 2.9, 4, "Kovai Facility Care"),
    job("job_5", "Helper for tile work", "Construction", "Gandhipuram",
        70000, "DAY", 5, 2, 2.2, 5, "Sri Balaji Builders"),
]

EARNINGS = [
    {
        "publicId": "e1", "status": "APPROVED", "amountPaise": 75000, "adjustmentPaise": 0,
        "adjustmentReason": None, "currency": "INR",
        "job": {"publicId": "job_9", "title": "Mason for 2-day site work",
                "startsOn": "2026-11-02", "endsOn": "2026-11-02"},
        "attendanceMinutes": 540, "approvedAt": "2026-11-02T10:00:00.000Z", "paidAt": None,
        "grossPaise": 75000, "commissionPaise": 7500, "netPaise": 67500, "commissionRateBp": 1000,
    },
    {
        "publicId": "e2", "status": "PAID", "amountPaise": 62000, "adjustmentPaise": -2050,
        "adjustmentReason": "Late arrival", "currency": "INR",
        "job": {"publicId": "job_8", "title": "Warehouse loading",
                "startsOn": "2026-11-03", "endsOn": "2026-11-03"},
        "attendanceMinutes": 480, "approvedAt": "2026-11-03T10:00:00.000Z",
        "paidAt": "2026-11-03T09:00:00.000Z",
        "grossPaise": 62000, "commissionPaise": 6200, "netPaise": 53750, "commissionRateBp": 1000,
    },
    {
        "publicId": "e3", "status": "PAID", "amountPaise": 95000, "adjustmentPaise": 0,
        "adjustmentReason": None, "currency": "INR",
        "job": {"publicId": "job_7", "title": "Event setup crew",
                "startsOn": "2026-10-24", "endsOn": "2026-10-24"},
        "attendanceMinutes": 600, "approvedAt": "2026-10-25T10:00:00.000Z",
        "paidAt": "2026-10-26T09:00:00.000Z",
        "grossPaise": 95000, "commissionPaise": 9500, "netPaise": 85500, "commissionRateBp": 1000,
    },
    {
        "publicId": "e4", "status": "PENDING", "amountPaise": 45050, "adjustmentPaise": 0,
        "adjustmentReason": None, "currency": "INR",
        "job": {"publicId": "job_6", "title": "Tile work — 1 day",
                "startsOn": "2026-11-03", "endsOn": "2026-11-03"},
        "attendanceMinutes": 420, "approvedAt": None, "paidAt": None,
        "grossPaise": 45050, "commissionPaise": 4505, "netPaise": 40545, "commissionRateBp": 1000,
    },
]

def _iso_in(minutes: int) -> str:
    """Mock-only: ISO timestamp N minutes from now (the app reads `respondBy`)."""
    return (datetime.now(timezone.utc) + timedelta(minutes=minutes)).isoformat().replace("+00:00", "Z")


OFFERS = [
    {
        "publicId": "of1",
        "status": "PENDING",
        "job": {"publicId": "job_2", "title": "Event setup crew", "city": "Coimbatore",
                "areaName": "Peelamedu", "payAmountPaise": 95000, "payType": "DAY",
                "employerName": "Coimbatore Expo Services"},
        "requirementSnapshot": "Needs 2+ yrs experience · 12 seats",
        "windowStart": "2026-11-03T00:00:00.000Z",
        "windowEnd": "2099-01-01T00:00:00.000Z",
        "respondBy": _iso_in(12),
        "expiringSoon": True,
        "distanceBand": "under 5 km",
        "reasonCodes": ["SKILL_MATCH", "NEARBY"],
    },
    {
        "publicId": "of2",
        "status": "PENDING",
        "job": {"publicId": "job_5", "title": "Painter — 1 day", "city": "Coimbatore",
                "areaName": "R.S. Puram", "payAmountPaise": 88000, "payType": "DAY",
                "employerName": "Kovai Interiors"},
        "requirementSnapshot": "No minimum experience · 4 seats",
        "windowStart": "2026-11-03T00:00:00.000Z",
        "windowEnd": "2099-01-01T00:00:00.000Z",
        "respondBy": _iso_in(45),
        "expiringSoon": False,
        "distanceBand": "under 10 km",
        "reasonCodes": ["SKILL_MATCH"],
    },
]


# ------------------------------------------------- employer (hire person) fixtures
# Enough shape-correct data for every /employer/* screen to render its real card
# layouts instead of empty states. Field sets mirror src/api/*.ts exactly —
# a missing nested object makes the screen blank, not merely sparse.

WORKERS = [
    {"publicId": "wrk_1", "fullName": "Murugan S", "photoUrl": None,
     "avgRatingMilli": 4600, "ratingsCount": 18, "jobsDoneCount": 24,
     "experienceYears": 6, "kycBadge": True,
     "skills": [{"skillId": "sk_mason", "name": "Mason"},
                {"skillId": "sk_tiling", "name": "Tile work"}]},
    {"publicId": "wrk_2", "fullName": "Lakshmi R", "photoUrl": None,
     "avgRatingMilli": 4300, "ratingsCount": 9, "jobsDoneCount": 12,
     "experienceYears": 3, "kycBadge": True,
     "skills": [{"skillId": "sk_clean", "name": "Cleaning"}]},
    {"publicId": "wrk_3", "fullName": "Karthik P", "photoUrl": None,
     "avgRatingMilli": 3900, "ratingsCount": 4, "jobsDoneCount": 5,
     "experienceYears": 2, "kycBadge": False,
     "skills": [{"skillId": "sk_loading", "name": "Loading"}]},
]

APPLICANTS = [
    {"application": {"publicId": "app_q1", "status": "APPLIED", "source": "APPLY",
                     "appliedAt": "2026-11-11T09:12:00.000Z", "decidedAt": None,
                     "decisionNote": None, "coverNote": "I have done 3 similar site jobs.",
                     "worker": WORKERS[0], "conflictWarning": False}},
    {"application": {"publicId": "app_q2", "status": "SHORTLISTED", "source": "APPLY",
                     "appliedAt": "2026-11-11T07:40:00.000Z", "decidedAt": "2026-11-11T10:05:00.000Z",
                     "decisionNote": None, "coverNote": None,
                     "worker": WORKERS[1], "conflictWarning": True}},
    {"application": {"publicId": "app_q3", "status": "WAITLISTED", "source": "QUICK_MATCH",
                     "appliedAt": "2026-11-10T15:20:00.000Z", "decidedAt": "2026-11-10T16:00:00.000Z",
                     "decisionNote": None, "coverNote": None,
                     "worker": WORKERS[2], "conflictWarning": False}},
]

CREW = {
    "items": [
        {"publicId": "crew_1", "status": "ACTIVE", "hiredAt": "2026-11-10T09:00:00.000Z",
         "releasedAt": None, "releasedReason": None, "applicationPublicId": "app_q2",
         "worker": WORKERS[1]},
        {"publicId": "crew_2", "status": "NO_SHOW", "hiredAt": "2026-11-10T09:00:00.000Z",
         "releasedAt": "2026-11-11T09:30:00.000Z", "releasedReason": "Did not report",
         "applicationPublicId": "app_q3", "worker": WORKERS[2]},
    ],
    "summary": {"seatsRequired": 6, "seatsFilled": 4, "seatsReleased": 1, "jobStatus": "HIRING"},
}

ROSTER = {
    "date": "2026-11-12",
    "rows": [
        {"worker": {"publicId": "wrk_0", "fullName": "Suresh K", "photoUrl": None,
                    "crewStatus": "ACTIVE"},
         "attendance": {"publicId": "att_1", "status": "CHECKED_IN", "workDate": "2026-11-12",
                        "checkInAt": "2026-11-12T03:32:00.000Z", "checkOutAt": None,
                        "checkSource": "QR", "durationMinutes": None, "correctionReason": None},
         "earningStatus": "NOT_READY"},
        {"worker": {"publicId": "wrk_2", "fullName": "Lakshmi R", "photoUrl": None,
                    "crewStatus": "ACTIVE"},
         "attendance": {"publicId": "att_2", "status": "APPROVED", "workDate": "2026-11-12",
                        "checkInAt": "2026-11-12T04:55:00.000Z",
                        "checkOutAt": "2026-11-12T11:30:00.000Z",
                        "checkSource": "QR", "durationMinutes": 360, "correctionReason": None},
         "earningStatus": "NOT_READY"},
        {"worker": {"publicId": "wrk_1", "fullName": "Murugan S", "photoUrl": None,
                    "crewStatus": "ACTIVE"},
         "attendance": {"publicId": "att_3", "status": "ABSENT", "workDate": "2026-11-12",
                        "checkInAt": None, "checkOutAt": None, "checkSource": None,
                        "durationMinutes": None, "correctionReason": None},
         "earningStatus": "NOT_READY"},
        {"worker": {"publicId": "wrk_3", "fullName": "Karthik P", "photoUrl": None,
                    "crewStatus": "RELEASED"},
         "attendance": None, "earningStatus": "HOLD"},
    ],
}

PAYMENT_PREVIEW = {
    "jobPublicId": "job_1", "jobTitle": "Mason for 3-day site work", "currency": "INR",
    "grossPaise": 300000, "commissionPaise": 30000, "netPaise": 270000,
    "gatewayFeePaise": 5400, "taxPaise": 972, "totalPaise": 306372,
    "commissionRateBp": 1000, "commissionPolicyVersion": 1,
    "allocations": [
        {"earningPublicId": "e1", "workerPublicId": "wrk_0", "workerName": "Suresh K",
         "grossPaise": 150000, "commissionPaise": 15000, "netPaise": 135000},
        {"earningPublicId": "e2", "workerPublicId": "wrk_2", "workerName": "Lakshmi R",
         "grossPaise": 150000, "commissionPaise": 15000, "netPaise": 135000},
    ],
    "collectable": True, "blockedReason": None, "existingOrder": None,
}

MATCH_RESULT = {
    "jobPublicId": "job_1", "weightsVersion": 3, "logId": "log_1",
    "candidates": [
        {"workerPublicId": "wrk_0", "score": 912, "distanceBand": "under 2 km",
         "signals": {"proximityMilli": 950, "skillMatchMilli": 900, "reliabilityMilli": 880,
                     "ratingMilli": 920, "recencyMilli": 700, "availabilityMilli": 1000,
                     "overlapMilli": 800},
         "reasonCodes": ["SKILL_MATCH", "NEARBY", "RELIABLE"],
         "worker": {"publicId": "wrk_0", "fullName": "Suresh K", "photoUrl": None,
                    "avgRatingMilli": 4600, "ratingsCount": 18, "jobsDoneCount": 24,
                    "experienceYears": 6,
                    "skills": [{"skillId": "sk_mason", "name": "Mason"},
                               {"skillId": "sk_tiling", "name": "Tile work"}]}},
        {"workerPublicId": "wrk_1", "score": 845, "distanceBand": "under 5 km",
         "signals": {"proximityMilli": 880, "skillMatchMilli": 850, "reliabilityMilli": 820,
                     "ratingMilli": 860, "recencyMilli": 640, "availabilityMilli": 900,
                     "overlapMilli": 700},
         "reasonCodes": ["SKILL_MATCH", "HIGH_RATING"],
         "worker": {"publicId": "wrk_1", "fullName": "Murugan S", "photoUrl": None,
                    "avgRatingMilli": 4300, "ratingsCount": 9, "jobsDoneCount": 12,
                    "experienceYears": 3,
                    "skills": [{"skillId": "sk_mason", "name": "Mason"}]}},
    ],
    "ignoredCount": 41, "takenMs": 128,
}


class Handler(BaseHTTPRequestHandler):
    def _send(self, payload, code=200):
        body = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass

    def do_OPTIONS(self):
        self._send({})

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/v1/health":
            return self._send({"data": {"status": "ok", "db": "up",
                                        "capabilities": {"paymentsLive": True,
                                                         "payoutsLive": False,
                                                         "paymentProvider": "razorpay"}}})
        if path == "/api/v1/me":
            return self._send({"data": HOST_ME if STATE["host"] else ME})
        if path == "/api/v1/employer/verification":
            return self._send({"data": VERIFICATION})
        if path == "/api/v1/admin/employer-verification":
            return self._send({"data": [{
                "publicId": "ev_mock_1", "kind": "MSME", "status": "SUBMITTED",
                "orgName": "Sri Balaji Builders", "city": "Coimbatore",
                "contactName": "Karthik R", "udyamNumber": "UDYAM-TN-01-0012345",
                "submittedAt": "2026-11-18T04:30:00.000Z",
            }]})
        if path == "/api/v1/catalog":
            return self._send({"data": {
                "areas": [{"publicId": "area_gandhipuram", "name": "Gandhipuram", "city": "Coimbatore"},
                          {"publicId": "area_peelamedu", "name": "Peelamedu", "city": "Coimbatore"},
                          {"publicId": "area_rs_puram", "name": "R.S. Puram", "city": "Coimbatore"}],
                "skills": [{"publicId": "sk_mason", "name": "Mason"},
                           {"publicId": "sk_tiling", "name": "Tile work"}],
                "categories": [{"publicId": "cat_construction", "code": "CONSTRUCTION", "name": "Construction"},
                               {"publicId": "cat_events", "code": "EVENTS", "name": "Events"}],
            }})
        if path == "/api/v1/welfare/catalog":
            return self._send({"data": []})
        if path == "/api/v1/notifications":
            return self._send({"data": []})
        if path == "/api/v1/sessions":
            return self._send({"data": []})
        if path.endswith("/earnings") and path.startswith("/api/v1/jobs/"):
            return self._send({"data": {"data": EARNINGS, "meta": {"nextCursor": None, "limit": 40}}})
        if path.endswith("/roster") and path.startswith("/api/v1/jobs/"):
            return self._send({"data": ROSTER})
        if path.endswith("/queue") and path.startswith("/api/v1/jobs/"):
            return self._send({"data": APPLICANTS})
        if path.endswith("/crew") and path.startswith("/api/v1/jobs/"):
            return self._send({"data": CREW})
        if path.endswith("/event-staff") and path.startswith("/api/v1/jobs/"):
            return self._send({"data": {"staff": []}})
        if path.startswith("/api/v1/matching/jobs/") and path.endswith("/candidates"):
            return self._send({"data": MATCH_RESULT})
        if path == "/api/v1/payments/orders/preview":
            return self._send({"data": PAYMENT_PREVIEW})
        if path == "/api/v1/jobs":
            return self._send({"data": JOBS})
        # contract-verified arrays (ApplicationCard[], Complaint[], WorkerPayout[], PendingRating[])
        if path.startswith("/api/v1/applications"):
            if "active=true" in self.path or "active=True" in self.path:
                return self._send({"data": [{
                    "publicId": "app_mock_1",
                    "status": "HIRED",
                    "source": "APPLY",
                    "appliedAt": "2026-11-02T09:00:00.000Z",
                    "job": {"publicId": "job_1", "title": "Mason for 3-day site work",
                            "city": "Coimbatore", "areaName": "Gandhipuram",
                            "startsOn": "2026-11-05", "endsOn": "2026-11-07",
                            "payAmountPaise": 75000, "payType": "DAY",
                            "headcountRequired": 6, "hiredCount": 4,
                            "employerName": "Sri Balaji Builders", "status": "HIRING"},
                }]})
            # fixture: two in-flight applications so the My Work rows render
            return self._send({"data": [
                {
                    "publicId": "app_mock_2",
                    "status": "APPLIED",
                    "source": "APPLY",
                    "appliedAt": "2026-11-03T09:00:00.000Z",
                    "job": {"publicId": "job_2", "title": "Event setup crew",
                            "city": "Coimbatore", "areaName": "Peelamedu",
                            "startsOn": "2026-11-05", "endsOn": "2026-11-05",
                            "payAmountPaise": 95000, "payType": "DAY",
                            "headcountRequired": 12, "hiredCount": 5,
                            "employerName": "Coimbatore Expo Services", "status": "HIRING"},
                },
                {
                    "publicId": "app_mock_3",
                    "status": "SHORTLISTED",
                    "source": "APPLY",
                    "appliedAt": "2026-11-02T09:00:00.000Z",
                    "job": {"publicId": "job_3", "title": "Warehouse loading",
                            "city": "Coimbatore", "areaName": "Singanallur",
                            "startsOn": "2026-11-05", "endsOn": "2026-11-06",
                            "payAmountPaise": 62050, "payType": "DAY",
                            "headcountRequired": 8, "hiredCount": 8,
                            "employerName": "Kovai Logistics", "status": "FILLED"},
                },
            ]})
        if path.startswith("/api/v1/complaints"):
            return self._send({"data": []})
        if path == "/api/v1/payments/payouts":
            return self._send({"data": []})
        if path == "/api/v1/ratings/pending":
            return self._send({"data": []})
        if path == "/api/v1/me/rating-summary":
            return self._send({"data": {"averageMilli": 4700, "count": 12, "breakdown": []}})
        if path.endswith("/event-attendance") and path.startswith("/api/v1/jobs/"):
            return self._send({"data": {
                "job": {"publicId": "job_2", "title": "Event setup crew",
                        "city": "Coimbatore", "areaName": "Peelamedu"},
                "date": "2026-11-12", "hasWorkDay": True,
                "summary": {"total": 2, "present": 1, "late": 0, "absent": 0, "notMarked": 1},
                "workers": [
                    {"worker": {"publicId": "wrk_1", "fullName": "Murugan S", "crewStatus": "ACTIVE"},
                     "status": "PRESENT", "recordPublicId": "att_1",
                     "checkInAt": "2026-11-12T03:30:00.000Z", "checkOutAt": None, "approved": False},
                    {"worker": {"publicId": "wrk_2", "fullName": "Lakshmi R", "crewStatus": "ACTIVE"},
                     "status": "NOT_MARKED", "recordPublicId": None,
                     "checkInAt": None, "checkOutAt": None, "approved": False},
                ]}})
        if path.endswith("/event-attendance/incentive") and path.startswith("/api/v1/jobs/"):
            return self._send({"data": {"amountPaise": 0, "note": None}})
        if path == "/api/v1/jobs/mine":
            return self._send({"data": JOBS})
        if path == "/api/v1/jobs/mine/summary":
            return self._send({"data": {
                "seatsFilled": sum(j["hiredCount"] for j in JOBS),
                "seatsRequired": sum(j["headcountRequired"] for j in JOBS),
                "openSeats": sum(j["headcountRequired"] - j["hiredCount"] for j in JOBS),
                "applicationsWaiting": sum(j["applicationCount"] for j in JOBS),
                "earningsReadyToApprove": {"count": 2, "paise": 150000},
                "attendanceToday": {"checkedIn": 3, "expected": 5, "absent": []},
            }})
        if path.startswith("/api/v1/jobs/") and path.count("/") == 4:
            jid = path.rsplit("/", 1)[-1]
            match = next((j for j in JOBS if j["publicId"] == jid), JOBS[0])
            return self._send({"data": match})
        if path == "/api/v1/earnings":
            return self._send({"data": {"data": EARNINGS, "meta": {"nextCursor": None, "limit": 40}}})

        if path == "/api/v1/quick-match":
            return self._send({"data": OFFERS})
        if path == "/api/v1/matching/offers":
            return self._send({"data": OFFERS})
        if path == "/api/v1/quick-match/availability":
            return self._send({"data": {"total": 42, "bands": [{"band": "under 5 km", "count": 11}]}})
        if path == "/api/v1/me/event-staff":
            return self._send({"data": {"events": []}})
        if path == "/api/v1/notifications/unread-count":
            return self._send({"data": {"unread": 3}})

        # visual-review fallback: collections render honest empty states instead of
        # an error card, so a screen's own layout can still be judged.
        if path.rstrip("/").rsplit("/", 1)[-1] in ("jobs", "attendance", "applications",
                                                   "notifications", "payouts", "offers",
                                                   "workers", "payments", "earnings"):
            return self._send({"data": {"data": [], "meta": {"nextCursor": None, "limit": 40}}})
        if path.rstrip("/").endswith(("mine", "list", "feed")):
            return self._send({"data": []})
        return self._send({"data": {}})

    def do_POST(self):
        path = urlparse(self.path).path
        if path == "/api/v1/employer/verification/msme":
            try:
                body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
            except Exception:
                body = {}
            check = VERIFICATION["checks"][1]
            check.update({"status": "SUBMITTED", "reference": str(body.get("udyamNumber", "")),
                          "submittedAt": "2026-11-18T06:00:00.000Z", "rejectionReason": None})
            VERIFICATION["blockedBy"] = ["MSME"] if VERIFICATION["checks"][0]["status"] == "VERIFIED" else ["KYC", "MSME"]
            VERIFICATION["canHire"] = False
            return self._send({"data": check})
        if path.startswith("/api/v1/admin/employer-verification/") and path.endswith("/decision"):
            return self._send({"data": {"publicId": "ev_mock_1", "status": "VERIFIED",
                                        "decidedAt": "2026-11-18T06:10:00.000Z"}})
        if path == "/api/v1/auth/otp/request":
            try:
                body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
                phone = str(body.get("phone", ""))
                STATE["host"] = STATE["host"] or phone.endswith("0002")
            except Exception:
                pass
            return self._send({"data": {"challengeId": "ch_mock", "cooldownSec": 0,
                                        "expiresSec": 300, "devCode": "123456"}})
        if path == "/api/v1/auth/otp/verify":
            body = {}
            try:
                body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
            except Exception:
                pass
            phone = str(body.get("phone", ""))
            acct = dict(ACCOUNT)
            STATE["host"] = STATE["host"] or phone.endswith("0002")
            if STATE["host"]:
                acct = dict(ACCOUNT, publicId="acc_mock_host", role="employer",
                            phoneMasked="+91 ****** 0002")
            return self._send({"data": {**TOKENS, "account": acct}})
        if path == "/api/v1/auth/refresh":
            return self._send({"data": TOKENS})
        if path == "/api/v1/auth/logout":
            return self._send({"data": {"ok": True}})
        if path.endswith("/attendance/token") and path.startswith("/api/v1/jobs/"):
            jid = path.split("/")[4]
            return self._send({"data": {"payload": "MOCK-QR-PAYLOAD", "expiresSec": 900,
                                        "rotateEverySec": 300, "jobPublicId": jid,
                                        "workDate": "2026-11-12"}})
        if path.rstrip("/").endswith(("mine", "list", "feed")):
            return self._send({"data": []})
        return self._send({"data": {}})


if __name__ == "__main__":
    print(f"mock SWON API on http://127.0.0.1:{PORT}/api/v1", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
