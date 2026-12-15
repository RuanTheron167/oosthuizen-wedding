/**
 * Carla & Barry — RSVP receiver.
 *
 * Bound to the "Oosthuizen Wedding" Google Sheet (Extensions → Apps Script).
 * The website POSTs each RSVP here as JSON; every RSVP becomes one row.
 * Setup steps are in README.md.
 */

const SHEET_NAME = "RSVPs";
const SUMMARY_NAME = "Opsomming / Summary";
const TIMEZONE = "Africa/Johannesburg";

// Who gets an email for every new RSVP. Add Carla & Barry's addresses here.
const NOTIFY_EMAILS = ["info@noresoft.co.za"];

const HEADERS = [
  "Ontvang / Received",
  "Naam / Name",
  "Kom? / Attending",
  "Volwassenes / Adults",
  "Ander gaste / Other guests",
  "Kinders / Children",
  "Dieet / Dietary",
  "Liedjie / Song",
  "Verblyf / Accommodation",
  "Taal / Language",
  "Vrydag braai / Friday braai",
  "Sondag ontbyt / Sunday breakfast",
  "Glamping-tent / Glamping tent",
];

const YES = "Ja / Yes";
const NO = "Nee / No";
const STAY_LABELS = {
  guesthouse: "Gastehuis / Guesthouse",
  glamping: "Glamping",
  camping: "Kampeer / Camping",
};
const TENT_LABELS = {
  bell: "Bell-tent / Bell tent",
  canvas: "Canvas-tent / Canvas tent",
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    // Honeypot field: bots fill it, people never see it. Pretend success.
    if (data.website) return json({ ok: true });

    const name = clean(data.name, 120);
    const yes = data.attending === "yes";
    if (!name || (data.attending !== "yes" && data.attending !== "no")) {
      return json({ ok: false, error: "invalid" });
    }
    if (yes && !STAY_LABELS[data.accommodation]) {
      return json({ ok: false, error: "invalid" });
    }

    const row = [
      new Date(),
      name,
      yes ? YES : NO,
      yes ? toInt(data.adults, 1, 20) : "",
      yes ? clean(data.guestNames, 500) : "",
      yes ? toInt(data.children, 0, 20) : "",
      yes ? clean(data.dietary, 300) : "",
      yes ? clean(data.song, 200) : "",
      yes ? STAY_LABELS[data.accommodation] : "",
      data.lang === "en" ? "EN" : "AF",
      yes ? yesNo(data.friday) : "",
      yes ? yesNo(data.sunday) : "",
      yes && data.accommodation === "glamping"
        ? TENT_LABELS[data.tent] || ""
        : "",
    ];

    getSheet().appendRow(row);
    notify(row);
    return json({ ok: true });
  } catch (err) {
    console.error(err);
    return json({ ok: false, error: "server" });
  } finally {
    lock.releaseLock();
  }
}

// Lets you open the web-app URL in a browser to check it is live.
function doGet() {
  return json({ ok: true, message: "RSVP endpoint is live" });
}

/**
 * Run once from the Apps Script editor (select "setup" → Run).
 * Creates the RSVP sheet with headers and a summary tab with live totals.
 */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(TIMEZONE);
  const sheet = getSheet();
  sheet.getRange("A:A").setNumberFormat("yyyy-mm-dd hh:mm");

  let summary = ss.getSheetByName(SUMMARY_NAME);
  if (!summary) summary = ss.insertSheet(SUMMARY_NAME);
  summary.clear();

  const r = "'" + SHEET_NAME + "'!";
  const rows = [
    ["Totaal / Total", ""],
    ["RSVPs ontvang / RSVPs received", "=COUNTA(" + r + "B2:B)"],
    ["Kom / Attending", "=COUNTIF(" + r + 'C2:C,"' + YES + '")'],
    ["Kom nie / Not attending", "=COUNTIF(" + r + 'C2:C,"' + NO + '")'],
    ["Volwassenes / Adults", "=SUM(" + r + "D2:D)"],
    ["Kinders / Children", "=SUM(" + r + "F2:F)"],
    ["Gaste totaal / Total guests", "=B5+B6"],
    ["", ""],
    ["Per verblyf (mense) / Per accommodation (people)", ""],
  ];
  Object.keys(STAY_LABELS).forEach(function (key) {
    const label = STAY_LABELS[key];
    rows.push([
      label,
      "=SUMIF(" +
        r +
        'I2:I,"' +
        label +
        '",' +
        r +
        "D2:D)+SUMIF(" +
        r +
        'I2:I,"' +
        label +
        '",' +
        r +
        "F2:F)",
    ]);
  });

  rows.push(["", ""]);
  rows.push(["Geleenthede (mense) / Events (people)", ""]);
  rows.push([
    "Vrydag braai / Friday braai",
    "=SUMIF(" +
      r +
      'K2:K,"' +
      YES +
      '",' +
      r +
      "D2:D)+SUMIF(" +
      r +
      'K2:K,"' +
      YES +
      '",' +
      r +
      "F2:F)",
  ]);
  rows.push([
    "Sondag ontbyt / Sunday breakfast",
    "=SUMIF(" +
      r +
      'L2:L,"' +
      YES +
      '",' +
      r +
      "D2:D)+SUMIF(" +
      r +
      'L2:L,"' +
      YES +
      '",' +
      r +
      "F2:F)",
  ]);

  rows.push(["", ""]);
  rows.push(["Glamping-tente (RSVPs) / Glamping tents (RSVPs)", ""]);
  const tentHeading = rows.length;
  Object.keys(TENT_LABELS).forEach(function (key) {
    const label = TENT_LABELS[key];
    rows.push([label, "=COUNTIF(" + r + 'M2:M,"' + label + '")']);
  });

  summary.getRange(1, 1, rows.length, 2).setValues(rows);
  summary.getRange("A1").setFontWeight("bold");
  summary.getRange("A9").setFontWeight("bold");
  summary.getRange("A14").setFontWeight("bold");
  summary.getRange("A" + tentHeading).setFontWeight("bold");
  summary.setColumnWidth(1, 340);
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME, 0);
  const header = sheet.getRange(1, 1, 1, HEADERS.length);
  if (header.getValues()[0].join("|") !== HEADERS.join("|")) {
    header.setValues([HEADERS]).setFontWeight("bold").setBackground("#efe2d0");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function notify(row) {
  if (!NOTIFY_EMAILS.length) return;
  try {
    const lines = HEADERS.map(function (h, i) {
      const v =
        row[i] instanceof Date
          ? Utilities.formatDate(row[i], TIMEZONE, "yyyy-MM-dd HH:mm")
          : row[i];
      return h + ": " + (v === "" ? "—" : v);
    });
    MailApp.sendEmail({
      to: NOTIFY_EMAILS.join(","),
      subject: "Nuwe RSVP / New RSVP: " + row[1] + " (" + row[2] + ")",
      body: lines.join("\n"),
    });
  } catch (err) {
    console.error("Email failed", err);
  }
}

// Trim, cap length, and stop spreadsheet formula injection (=, +, -, @).
function clean(value, max) {
  let s = String(value == null ? "" : value)
    .trim()
    .slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

// Friday/Sunday answers; blank if an older version of the page didn't send them.
function yesNo(value) {
  if (value === "yes") return YES;
  if (value === "no") return NO;
  return "";
}

function toInt(value, min, max) {
  const n = parseInt(value, 10);
  if (isNaN(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
