"""
Common HTML parsing utilities for VLR.GG scrapers
"""
import json
import logging
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional
from urllib.parse import urlparse

from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from utils.constants import VLR_DISPLAY_TIMEZONE, VLR_OFFSET_CACHE_FILE

logger = logging.getLogger(__name__)


def extract_text_content(element, strip: bool = True) -> str:
    """Extract text content from an HTML element safely"""
    if not element:
        return ""
    return element.text(strip=strip)


def extract_prize_value(prize_elem) -> str:
    """
    Extract prize value from VLR.GG prize elements.
    Handles both monetary values ($250,000) and TBD cases.
    """
    if not prize_elem:
        return ""

    full_text = prize_elem.text(strip=True)

    # Split before "Prize Pool" label to get just the value
    parts = re.split(r'(?=Prize Pool|prize pool)', full_text, flags=re.IGNORECASE)
    if not parts:
        return ""

    first_part = re.sub(r'\s+', ' ', parts[0].strip())

    # Check for TBD
    if first_part.upper() == "TBD":
        return "TBD"
    # Check for dollar amounts
    elif re.match(r'^\$[\d,]+$', first_part):
        return first_part
    # Check for numeric values (add $ if missing)
    elif re.match(r'^[\d,]+$', first_part) and len(first_part) > 2:
        return "$" + first_part

    return ""


def extract_date_range(dates_elem) -> str:
    """
    Extract date range from VLR.GG date elements.
    Handles patterns like "Jul 15—Aug 31" and "Sep 15—TBD"
    """
    if not dates_elem:
        return ""

    full_text = dates_elem.text(strip=True)

    # Try to find date patterns first
    date_match = re.search(r"[A-Za-z]{3}\s+\d+[—\-–]+[A-Za-z]*\s*\d+", full_text)
    if date_match:
        return date_match.group()

    # Check for TBD in dates or fallback parsing
    if re.search(r"\bTBD\b", full_text, re.IGNORECASE):
        return "TBD"

    # Fallback: look for month abbreviations
    lines = full_text.split('\n')
    for line in lines:
        line = line.strip()
        if not line or any(keyword in line.lower() for keyword in ['dates', 'label', 'prize', 'pool']):
            continue

        if (any(month in line for month in ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                                          'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']) or
            '\u2014' in line):
            return line

    return ""


def extract_region_from_flag(flag_elem) -> str:
    """Extract region code from flag element class attribute"""
    if not flag_elem:
        return ""

    class_attr = flag_elem.attributes.get("class", "")
    return class_attr.replace("flag mod-", "").strip()


def normalize_image_url(src: str, base_url: str = "https://www.vlr.gg") -> str:
    """Normalize image URLs to absolute URLs"""
    if not src:
        return ""

    if src.startswith("//"):
        return "https:" + src
    elif src.startswith("/"):
        return base_url + src
    else:
        return src


def build_full_url(href: str, base_url: str = "https://www.vlr.gg") -> str:
    """Build full URL from relative href"""
    if not href:
        return ""
    return base_url + href if href.startswith("/") else href


def extract_tournament_icon(item) -> str:
    """Normalize icon URL extraction from a match/event item."""
    icon_elem = item.css_first(".match-item-icon img") or item.css_first("img")
    if not icon_elem:
        return ""
    src = icon_elem.attributes.get("src", "")
    return normalize_image_url(src)


def extract_match_teams(item, selector: str = ".h-match-team") -> tuple[dict, dict]:
    """
    Extract team info from a match item.
    Returns (team1_dict, team2_dict) each with name, flag, score.
    """
    teams = []
    for team_elem in item.css(selector):
        name_elem = team_elem.css_first(
            ".h-match-team-name"
        ) or team_elem.css_first(
            ".match-item-vs-team-name"
        )
        name = name_elem.text().strip() if name_elem else "TBD"

        flag_elem = team_elem.css_first(".flag")
        flag = ""
        if flag_elem:
            flag_class = flag_elem.attributes.get("class", "")
            flag = flag_class.replace(" mod-", "").replace("16", "_")
            flag = flag.replace("flag ", "") if flag.startswith("flag ") else flag

        score_elem = team_elem.css_first(
            ".h-match-team-score"
        ) or team_elem.css_first(
            ".match-item-vs-team-score"
        )
        score = score_elem.text().strip() if score_elem else ""

        teams.append({"name": name, "flag": flag, "score": score})

    while len(teams) < 2:
        teams.append({"name": "TBD", "flag": "", "score": ""})

    return teams[0], teams[1]


# --- Timestamp parsing helpers (moved from matches.py) ---

def parse_eta_to_timedelta(eta_text: str) -> Optional[timedelta]:
    """Parse '4h 1m' / '1d 2h' / '30m' into timedelta. Returns None for LIVE/ago/unparseable."""
    if not eta_text:
        return None
    eta_text = eta_text.strip()
    if not eta_text or "LIVE" in eta_text.upper() or "ago" in eta_text.lower():
        return None
    pattern = re.findall(r"(\d+)\s*([dhm])", eta_text.lower())
    if not pattern:
        return None
    total = timedelta()
    for value, unit in pattern:
        value = int(value)
        if unit == "d":
            total += timedelta(days=value)
        elif unit == "h":
            total += timedelta(hours=value)
        elif unit == "m":
            total += timedelta(minutes=value)
    return total if total > timedelta() else None


# Timezone evidence (2026-12-03, curl without cookies, results page vs. match detail pages):
#   Wildcard vs Shopify Rebellion Black: label "Thu, December 3, 2026" 10:30 AM,
#     detail text "10:30 AM KST"; ETA "3h 32m" at 05:01 UTC => true start 01:30 UTC.
#   Nongshim RedForce vs FOR YOU: label 5:00 PM Nov 30; 2Game vs Mafiosos: 8:00 AM Nov 28.
# The list-page labels and .match-item-time are NOT US Eastern: vlr.gg renders them in
# the requester's zone (geolocated; cookies/X-Forwarded-For do not change it), so no
# fixed zone is right. The offset is therefore calibrated at runtime from the upcoming
# page: for items with a countdown under 1 day,
#     offset = (label + time as naive local) - (now_utc + eta)
# median over usable items, rounded to 15 minutes (see calibrate_display_offset).
# (Detail-page data-utc-ts is US Eastern wall time, not UTC; parked, not used here.)
_display_offset: Optional[tuple[timedelta, datetime]] = None


def get_display_offset() -> Optional[tuple[timedelta, datetime]]:
    """Return (offset, measured_at_utc) of the cached display offset, or None."""
    return _display_offset


def set_display_offset(offset: timedelta, measured_at: Optional[datetime] = None) -> None:
    global _display_offset
    _display_offset = (offset, measured_at or datetime.now(timezone.utc))
    # Kept on disk so a restart during a period without countdowns still has an offset
    try:
        Path(VLR_OFFSET_CACHE_FILE).write_text(json.dumps(
            {"seconds": offset.total_seconds(), "measured_at": _display_offset[1].isoformat()}
        ))
    except OSError as e:
        logger.warning("Could not store display offset: %s", e)


def restore_display_offset() -> None:
    """Load the last stored offset. Its old measured_at keeps it due for recalibration."""
    global _display_offset
    try:
        data = json.loads(Path(VLR_OFFSET_CACHE_FILE).read_text())
        _display_offset = (
            timedelta(seconds=data["seconds"]),
            datetime.fromisoformat(data["measured_at"]),
        )
    except FileNotFoundError:
        pass
    except (OSError, ValueError, KeyError, TypeError) as e:
        logger.warning("Ignoring stored display offset: %s", e)


def reset_display_offset() -> None:
    global _display_offset
    _display_offset = None


restore_display_offset()


def clean_date_label(text: str) -> str:
    """'Thu, December 3, 2026 \n Today' -> 'Thu, December 3, 2026' (drops tag text)."""
    for line in (text or "").split("\n"):
        line = line.strip()
        if line:
            # tag text may share the line: 'Thu, December 3, 2026 Today'
            return re.sub(r"(?<=\d{4})\s+(Today|Tomorrow|Yesterday)$", "", line)
    return ""


def _parse_naive_local(date_str: str, time_text: str, now_local: Optional[datetime] = None):
    """Parse label + time into a naive local datetime, or None.

    'Today'/'Tomorrow' labels need now_local (naive, in the display zone).
    """
    date_str = clean_date_label(date_str)
    time_text = (time_text or "").strip()
    if not date_str or not time_text or time_text.upper() in ("TBD", "LIVE", "-"):
        return None

    # Remove day-of-week prefix like "Mon, "
    cleaned_date = re.sub(r"^[A-Za-z]+,\s*", "", date_str)
    if cleaned_date.lower() in ("today", "tomorrow"):
        if now_local is None:
            return None
        base = now_local + (timedelta(days=1) if cleaned_date.lower() == "tomorrow" else timedelta())
        cleaned_date = base.strftime("%B %d, %Y")

    parsed_time = None
    for fmt in ("%I:%M %p", "%H:%M"):
        try:
            parsed_time = datetime.strptime(time_text, fmt).time()
            break
        except ValueError:
            continue
    if parsed_time is None:
        return None

    parsed_date = None
    for fmt in ("%B %d, %Y", "%b %d, %Y"):
        try:
            parsed_date = datetime.strptime(cleaned_date, fmt).date()
            break
        except ValueError:
            continue
    if parsed_date is None:
        return None
    return datetime.combine(parsed_date, parsed_time)


def calibrate_display_offset(entries, now: Optional[datetime] = None) -> Optional[timedelta]:
    """Estimate the display-zone UTC offset from upcoming-page items.

    entries: iterable of (date_label, time_text, eta_text). Only items with a countdown
    under 1 day are used. Returns the median offset rounded to 15 minutes, or None.
    """
    now = now or datetime.now(timezone.utc)
    now_naive = now.astimezone(timezone.utc).replace(tzinfo=None)
    samples = []
    for date_str, time_text, eta_text in entries:
        eta = parse_eta_to_timedelta(eta_text)
        if eta is None or eta >= timedelta(days=1):
            continue
        local = _parse_naive_local(date_str, time_text)
        if local is None:
            continue
        samples.append((local - (now_naive + eta)).total_seconds())
    if not samples:
        return None
    samples.sort()
    mid = len(samples) // 2
    median = samples[mid] if len(samples) % 2 else (samples[mid - 1] + samples[mid]) / 2
    return timedelta(seconds=round(median / 900) * 900)


def update_display_offset(entries, now: Optional[datetime] = None) -> Optional[timedelta]:
    """Calibrate from entries and cache the result if one could be measured."""
    offset = calibrate_display_offset(entries, now)
    if offset is not None:
        set_display_offset(offset, now)
    return offset


def _fallback_zone() -> Optional[ZoneInfo]:
    """VLR_DISPLAY_TIMEZONE as ZoneInfo; None if unset or invalid (logged, not raised)."""
    if not VLR_DISPLAY_TIMEZONE:
        return None
    try:
        return ZoneInfo(VLR_DISPLAY_TIMEZONE)
    except (ZoneInfoNotFoundError, ValueError):
        logger.warning("Ignoring invalid VLR_DISPLAY_TIMEZONE %r", VLR_DISPLAY_TIMEZONE)
        return None


def display_offset_is_stale(max_age: timedelta, now: Optional[datetime] = None) -> bool:
    """True if there is no cached offset or it was measured longer than max_age ago."""
    if _display_offset is None:
        return True
    now = now or datetime.now(timezone.utc)
    return now - _display_offset[1] > max_age


def combine_date_and_time(
    date_str: str,
    time_text: str,
    offset: Optional[timedelta] = None,
    now: Optional[datetime] = None,
) -> str:
    """Parse 'Mon, February 9, 2026' + '4:00 AM' -> UTC timestamp string.

    The local zone is the explicit offset, else the cached calibrated offset, else
    VLR_DISPLAY_TIMEZONE; with none of them returns ''. Also '' on parse failure.
    """
    if offset is None and _display_offset is not None:
        offset = _display_offset[0]
    now = now or datetime.now(timezone.utc)

    if offset is not None:
        now_local = (now + offset).replace(tzinfo=None)
        local = _parse_naive_local(date_str, time_text, now_local)
        if local is None:
            return ""
        return (local - offset).strftime("%Y-%m-%d %H:%M:%S")

    display_tz = _fallback_zone()
    if display_tz is not None:
        local = _parse_naive_local(date_str, time_text, now.astimezone(display_tz).replace(tzinfo=None))
        if local is None:
            return ""
        return local.replace(tzinfo=display_tz).astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    return ""


def parse_match_timestamp(item, date_str: str) -> str:
    """Multi-strategy timestamp extraction for an upcoming match item.

    1. .moment-tz-convert[data-utc-ts]
    2. date label + .match-item-time + calibrated offset (minute precision)
    3. .ml-eta countdown -> utcnow() + delta (hour-coarse for far matches)
    4. '' if all fail
    """
    ts_elem = item.css_first(".moment-tz-convert")
    if ts_elem:
        unix_ts = ts_elem.attributes.get("data-utc-ts")
        if unix_ts:
            try:
                return datetime.fromtimestamp(
                    int(unix_ts), tz=timezone.utc
                ).strftime("%Y-%m-%d %H:%M:%S")
            except (ValueError, OSError):
                pass

    time_elem = item.css_first(".match-item-time")
    if time_elem:
        result = combine_date_and_time(date_str, time_elem.text().strip())
        if result:
            return result

    eta_elem = item.css_first(".ml-eta")
    if eta_elem:
        delta = parse_eta_to_timedelta(eta_elem.text())
        if delta is not None:
            utc_dt = datetime.now(timezone.utc) + delta
            return utc_dt.strftime("%Y-%m-%d %H:%M:%S")

    return ""


# --- Shared helpers for new scrapers ---

def parse_href_id_slug(href: str) -> tuple[str, str]:
    """Extract numeric ID and slug from VLR hrefs like '/player/1234/tenz'.

    Returns (id, slug). Either may be '' if not found.
    """
    if not href:
        return "", ""
    parts = href.strip("/").split("/")
    for i, part in enumerate(parts):
        if part.isdigit():
            slug = parts[i + 1] if i + 1 < len(parts) else ""
            return part, slug
    return "", ""


_PLATFORM_PATTERNS = {
    "twitter": ("twitter.com", "x.com"),
    "twitch": ("twitch.tv",),
    "instagram": ("instagram.com",),
    "youtube": ("youtube.com", "youtu.be"),
    "discord": ("discord.gg", "discord.com"),
    "facebook": ("facebook.com",),
    "vk": ("vk.com",),
}


def infer_platform(url: str) -> str:
    """Detect social platform from URL. Returns lowercase name or 'other'."""
    if not url:
        return "other"
    host = urlparse(url).netloc.lower().lstrip("www.")
    for platform, domains in _PLATFORM_PATTERNS.items():
        if any(d in host for d in domains):
            return platform
    return "other"


def parse_match_items(html, container_selector: str = "a.wf-module-item.match-item") -> list[dict]:
    """Parse match list items shared by player/team match history pages.

    Returns list of dicts with: url, teams, scores, event, date, status.
    """
    items = html.css(container_selector)
    results = []
    for item in items:
        href = item.attributes.get("href", "")
        match_id, _ = parse_href_id_slug(href)
        url = build_full_url(href)

        # Teams
        team_elems = item.css(".match-item-vs-team")
        teams = []
        for te in team_elems:
            name_el = te.css_first(".match-item-vs-team-name")
            score_el = te.css_first(".match-item-vs-team-score")
            name = name_el.text(strip=True) if name_el else "TBD"
            score = score_el.text(strip=True) if score_el else ""
            teams.append({"name": name, "score": score})
        while len(teams) < 2:
            teams.append({"name": "TBD", "score": ""})

        # Event
        event_el = item.css_first(".match-item-event")
        event_text = ""
        if event_el:
            lines = [l.strip() for l in event_el.text().split("\n") if l.strip()]
            event_text = lines[-1] if lines else ""
        series_el = item.css_first(".match-item-event-series")
        event_series = " ".join(series_el.text().split()) if series_el else ""

        # ETA / status
        eta_el = item.css_first(".ml-status") or item.css_first(".ml-eta")
        status = eta_el.text(strip=True) if eta_el else ""

        timestamp = parse_match_timestamp(item, "")

        results.append({
            "match_id": match_id,
            "url": url,
            "team1": teams[0],
            "team2": teams[1],
            "event": event_text,
            "event_series": event_series,
            "status": status,
            "timestamp": timestamp,
        })

    return results
