/**
 * Countries for nationality and the phone's country code: ISO 3166-1
 * alpha-2 code and international dialling code. Names come from
 * `Intl.DisplayNames`, so they need no translation table.
 */
const table = `
AD 376|AE 971|AF 93|AG 1|AL 355|AM 374|AO 244|AR 54|AT 43|AU 61|AZ 994|BA 387|BB 1|BD 880|BE 32|BG 359|BH 973|
BN 673|BO 591|BR 55|BS 1|BT 975|BW 267|BY 375|BZ 501|CA 1|CH 41|CI 225|CL 56|CM 237|CN 86|CO 57|CR 506|CU 53|
CY 357|CZ 420|DE 49|DK 45|DM 1|DO 1|DZ 213|EC 593|EE 372|EG 20|ES 34|ET 251|FI 358|FJ 679|FR 33|GA 241|GB 44|
GE 995|GH 233|GR 30|GT 502|HK 852|HN 504|HR 385|HU 36|ID 62|IE 353|IL 972|IN 91|IQ 964|IS 354|IT 39|JM 1|JO 962|
JP 81|KE 254|KG 996|KH 855|KR 82|KW 965|KZ 7|LA 856|LB 961|LI 423|LK 94|LT 370|LU 352|LV 371|MA 212|MC 377|
MD 373|ME 382|MG 261|MK 389|MN 976|MO 853|MT 356|MU 230|MV 960|MX 52|MY 60|MZ 258|NA 264|NG 234|NI 505|NL 31|
NO 47|NP 977|NZ 64|OM 968|PA 507|PE 51|PH 63|PK 92|PL 48|PR 1|PT 351|PY 595|QA 974|RO 40|RS 381|RW 250|SA 966|
SC 248|SE 46|SG 65|SI 386|SK 421|SM 378|SN 221|SV 503|TH 66|TN 216|TR 90|TT 1|TW 886|TZ 255|UA 380|UG 256|US 1|
UY 598|UZ 998|VA 39|VE 58|VN 84|ZA 27|ZM 260|ZW 263`;

export type Country = {
  /** ISO 3166-1 alpha-2, e.g. "GB". */
  readonly code: string;
  /** Without the plus, e.g. "44". */
  readonly dial: string;
  readonly name: string;
};

let cached: readonly Country[] | null = null;

/** Every country, sorted by its English name. Built once, on first use. */
export function listCountries(): readonly Country[] {
  if (cached) return cached;
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  cached = table
    .split(/[|\n]/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [code = "", dial = ""] = entry.split(" ");
      return { code, dial, name: names.of(code) ?? code };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
  return cached;
}

export const findCountry = (code: string): Country | undefined =>
  listCountries().find((country) => country.code === code);

/** The visitor's country from their browser language ("en-GB" → "GB"), if we list it. */
export function guessCountry(): string {
  if (typeof navigator === "undefined") return "";
  for (const tag of navigator.languages ?? [navigator.language]) {
    try {
      const region = new Intl.Locale(tag).maximize().region;
      if (region && findCountry(region)) return region;
    } catch {
      // An invalid language tag: try the next one.
    }
  }
  return "";
}
