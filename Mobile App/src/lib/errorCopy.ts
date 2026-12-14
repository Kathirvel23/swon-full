/**
 * Plain-language error copy.
 *
 * Backend messages are written for engineers ("endsOn must be on or after
 * startsOn", "VALIDATION_FAILED"). A worker on a phone should never read
 * those. Every screen already renders `errorMessage(error)`; this module is
 * the single place that decides what that sentence actually says.
 *
 * Rules:
 *  1. A known technical message maps to a plain sentence people understand.
 *  2. Validation detail arrays ("details: [{path,message}]") are reduced to
 *     the first field, phrased as an instruction.
 *  3. If nothing matches, the sentence stays generic — never the raw code.
 *
 * Add a pattern here, not a special case in a screen.
 */

type Detail = { path?: string | Array<string | number>; message?: string };

export const ERROR_COPY = {
  dateOrder: 'The ending date must be the same as or after the starting date.',
  datePast: 'The starting date cannot be in the past. Pick today or a later date.',
  timeOrder: 'The shift end time must be after the shift start time.',
  payRange: 'Enter a fair pay amount — the maximum must be higher than the minimum.',
  payPositive: 'Pay must be a positive amount.',
  slots: 'Choose how many people you need — at least one.',
  phone: 'Enter a valid 10-digit Indian mobile number.',
  otpWrong: 'That code is not correct. Check the SMS and try again.',
  otpExpired: 'That code has expired. Tap "Send code" to get a new one.',
  otpTooMany: 'Too many attempts. Please wait a few minutes and try again.',
  otpCooldown: 'Please wait a few seconds before asking for another code.',
  otpUnavailable: 'We could not send the SMS right now. Please try again in a minute.',
  area: 'Choose your area first.',
  required: 'Please fill in the highlighted fields.',
  duplicate: 'That is already saved — nothing to change.',
  expired: 'Your session has ended. Please log in again.',
  permission: 'Your account cannot do this. Contact SWON support if this looks wrong.',
  notFound: 'We could not find that. It may have been removed.',
  rateLimit: 'Too many tries in a short time. Please wait a minute.',
  tooLarge: 'That file is too large. Use a photo under 5 MB.',
  offline: 'No internet connection. Check your network and try again.',
  timeout: 'The connection is slow. Please try again.',
  server: 'Something went wrong on our side. Please try again in a moment.',
  generic: 'Something went wrong. Please try again.',
} as const;

/** Technical message → plain sentence. First match wins. */
const PATTERNS: [RegExp, keyof typeof ERROR_COPY][] = [
  [/endsOn must be on or after startsOn/i, 'dateOrder'],
  [/must be on or after/i, 'dateOrder'],
  [/startsOn (must|should) be|start date is in the past/i, 'datePast'],
  [/endTime.*(after|greater)|endsAt.*(after|greater)|shift end/i, 'timeOrder'],
  [/payMax.*payMin|max.*greater than.*min/i, 'payRange'],
  [/amountPaise must be (positive|an integer)/i, 'payPositive'],
  [/slots|headcount|people needed/i, 'slots'],
  [/supported indian mobile|invalid.*(phone|mobile)|phone.*invalid/i, 'phone'],
  [/otp.*(wrong|invalid|incorrect)|incorrect.*otp/i, 'otpWrong'],
  [/otp_expired|otp.*expired|expired.*otp/i, 'otpExpired'],
  [/otp_max_attempts|too many.*attempt/i, 'otpTooMany'],
  [/otp_cooldown|cooldown/i, 'otpCooldown'],
  [/otp provider|sms.*(not configured|failed)|could not reach the otp/i, 'otpUnavailable'],
  [/area.*(required|missing)|choose.*area/i, 'area'],
  [/already|idempoten/i, 'duplicate'],
  [/token|session|unauthenticated|authentication/i, 'expired'],
  [/not allowed|forbidden|permission|role/i, 'permission'],
  [/not found/i, 'notFound'],
];

/** Backend field path → the field's name in the app. */
const FIELD_LABEL: Record<string, string> = {
  startsOn: 'starting date',
  endsOn: 'ending date',
  startTime: 'start time',
  endTime: 'end time',
  payMinPaise: 'pay amount',
  payMaxPaise: 'pay amount',
  slots: 'number of people',
  areaId: 'area',
  title: 'job title',
  description: 'description',
  fullName: 'full name',
  phone: 'mobile number',
  otp: 'code',
  bio: 'about you',
  experienceYears: 'experience',
};

const sentenceCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function friendlyValidation(details: unknown): string | null {
  if (!Array.isArray(details) || details.length === 0) return null;
  const first = details[0] as Detail;
  // The API joins the zod path ("endsOn", "pay.min"); a raw zod issue sends an
  // array. Accept both — a TypeError here used to escape errorMessage() and
  // leave the user with a blank error box instead of a sentence.
  const raw = first?.path;
  const field = (Array.isArray(raw) ? String(raw[raw.length - 1] ?? '') : (raw ?? '').split('.').pop()) ?? '';
  const label = FIELD_LABEL[field];
  if (label) return `Please check the ${label} and try again.`;
  if (typeof first?.message === 'string' && first.message.length > 0) {
    // Zod's own wording ("Too small: expected string to have >=2 characters")
    // is not something a worker should read.
    if (/^(too small|too big|invalid input|expected|string must|number must|required)/i.test(first.message)) {
      return ERROR_COPY.required;
    }
    return sentenceCase(first.message) + '.';
  }
  return null;
}

/**
 * Turn any thrown value into one sentence a user can act on.
 * `status`/`kind` come from AppError; plain Errors fall through to patterns.
 */
export function friendlyMessage(input: {
  message?: string;
  status?: number;
  kind?: string;
  details?: unknown;
}): string {
  const { message = '', status, kind, details } = input;

  if (kind === 'network') return ERROR_COPY.offline;
  if (kind === 'rate_limit' || status === 429) return ERROR_COPY.rateLimit;
  if (kind === 'too_large' || status === 413) return ERROR_COPY.tooLarge;
  if (kind === 'timeout') return ERROR_COPY.timeout;
  if (kind === 'auth' || status === 401) return ERROR_COPY.expired;
  if (kind === 'permission' || status === 403) return ERROR_COPY.permission;
  if (kind === 'not_found' || status === 404) return ERROR_COPY.notFound;
  if (kind === 'server' || (status != null && status >= 500)) return ERROR_COPY.server;

  const fromDetails = friendlyValidation(details);
  if (fromDetails) return fromDetails;

  for (const [re, key] of PATTERNS) {
    if (re.test(message)) return ERROR_COPY[key];
  }

  if (/validation failed/i.test(message)) return ERROR_COPY.required;

  // A sentence the user can read is better than a code; anything that looks
  // like an identifier (snake_case / camelCase / ALLCAPS) is not shown.
  const looksTechnical = /[A-Z_]{4,}|^[a-z]+[A-Z]/.test(message) || /\.(js|ts)/.test(message);
  if (message && !looksTechnical) return sentenceCase(message);
  return ERROR_COPY.generic;
}
