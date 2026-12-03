from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
import httpx
from selectolax.parser import HTMLParser

from api.scrapers.matches import (
    _parse_results_page,
    _parse_upcoming_page,
    vlr_live_score,
    vlr_upcoming_matches,
)
from utils.html_parsers import calibrate_display_offset, get_display_offset, parse_match_timestamp, set_display_offset
from utils.cache_manager import cache_manager


UPCOMING_HTML = """
<html>
  <div class="js-home-matches-upcoming">
    <a class="wf-module-item">
      <div class="h-match-eta mod-upcoming">51m</div>
      <div class="h-match-team">
        <div class="h-match-team-name">Alpha</div>
      </div>
      <div class="h-match-team">
        <div class="h-match-team-name">Beta</div>
      </div>
    </a>
  </div>
</html>
"""


LIVE_HTML = """
<html>
  <div class="js-home-matches-upcoming">
    <a class="wf-module-item" href="/123">
      <div class="h-match-eta mod-live">LIVE</div>
      <div class="h-match-team">
        <div class="h-match-team-name">Team One</div>
        <div class="h-match-team-score">12</div>
        <div class="h-match-team-rounds">
          <span class="mod-ct">6</span>
        </div>
      </div>
      <div class="h-match-team"></div>
    </a>
  </div>
</html>
"""


MATCH_DETAIL_HTML = "<html></html>"

MULTI_LIVE_HTML = """
<html>
  <div class="js-home-matches-upcoming">
    <a class="wf-module-item" href="/101">
      <div class="h-match-eta mod-live">LIVE</div>
      <div class="h-match-team"><div class="h-match-team-name">One</div><div class="h-match-team-score">1</div></div>
      <div class="h-match-team"><div class="h-match-team-name">Two</div><div class="h-match-team-score">2</div></div>
    </a>
    <a class="wf-module-item" href="/102">
      <div class="h-match-eta mod-live">LIVE</div>
      <div class="h-match-team"><div class="h-match-team-name">Three</div><div class="h-match-team-score">3</div></div>
      <div class="h-match-team"><div class="h-match-team-name">Four</div><div class="h-match-team-score">4</div></div>
    </a>
    <a class="wf-module-item" href="/103">
      <div class="h-match-eta mod-live">LIVE</div>
      <div class="h-match-team"><div class="h-match-team-name">Five</div><div class="h-match-team-score">5</div></div>
      <div class="h-match-team"><div class="h-match-team-name">Six</div><div class="h-match-team-score">6</div></div>
    </a>
  </div>
</html>
"""


class FakeResponse:
    def __init__(self, status_code: int, text: str):
        self.status_code = status_code
        self.text = text


class FakeAsyncClient:
    def __init__(self, responses: dict[str, list[FakeResponse]]):
        self._responses = responses
        self.calls: list[tuple[str, int | None]] = []

    async def get(self, url: str, timeout=None):
        self.calls.append((url, timeout))
        return self._responses[url].pop(0)


@pytest.mark.anyio
async def test_vlr_upcoming_matches_handles_missing_homepage_fields(monkeypatch):
    cache_manager.clear_all()
    client = FakeAsyncClient(
        {
            "https://www.vlr.gg": [FakeResponse(200, UPCOMING_HTML)],
        }
    )

    monkeypatch.setattr("api.scrapers.matches.get_http_client", lambda: client)

    data = await vlr_upcoming_matches()

    assert data == {
        "data": {
            "status": 200,
            "segments": [
                {
                    "team1": "Alpha",
                    "team2": "Beta",
                    "flag1": "",
                    "flag2": "",
                    "time_until_match": "51m from now",
                    "match_series": "",
                    "match_event": "",
                    "unix_timestamp": "",
                    "match_page": "",
                }
            ],
        }
    }
    cache_manager.clear_all()


@pytest.mark.anyio
async def test_vlr_live_score_handles_missing_homepage_fields(monkeypatch):
    cache_manager.clear_all()
    client = FakeAsyncClient(
        {
            "https://www.vlr.gg": [FakeResponse(200, LIVE_HTML)],
            "https://www.vlr.gg/123": [FakeResponse(200, MATCH_DETAIL_HTML)],
        }
    )

    monkeypatch.setattr("api.scrapers.matches.get_http_client", lambda: client)

    data = await vlr_live_score()

    assert data == {
        "data": {
            "status": 200,
            "segments": [
                {
                    "team1": "Team One",
                    "team2": "TBD",
                    "flag1": "",
                    "flag2": "",
                    "team1_logo": "",
                    "team2_logo": "",
                    "score1": "12",
                    "score2": "",
                    "team1_round_ct": "6",
                    "team1_round_t": "N/A",
                    "team2_round_ct": "N/A",
                    "team2_round_t": "N/A",
                    "map_number": "Unknown",
                    "current_map": "Unknown",
                    "time_until_match": "LIVE",
                    "match_event": "",
                    "match_series": "",
                    "unix_timestamp": "",
                    "match_page": "https://www.vlr.gg/123",
                }
            ],
        }
    }
    cache_manager.clear_all()


@pytest.mark.anyio
async def test_vlr_live_score_limits_concurrent_detail_fetches_and_falls_back_on_timeout(monkeypatch):
    cache_manager.clear_all()
    client = FakeAsyncClient(
        {
            "https://www.vlr.gg": [FakeResponse(200, MULTI_LIVE_HTML)],
        }
    )

    active_fetches = 0
    max_active_fetches = 0

    async def fake_fetch_with_retries(url, *, client=None, timeout=None, max_retries=3, request_delay=1.0):
        nonlocal active_fetches, max_active_fetches
        if url == "https://www.vlr.gg":
            return await client.get(url, timeout=timeout)

        active_fetches += 1
        max_active_fetches = max(max_active_fetches, active_fetches)
        try:
            if url.endswith("/102"):
                raise httpx.ReadTimeout("timed out")
            return FakeResponse(200, MATCH_DETAIL_HTML)
        finally:
            active_fetches -= 1

    monkeypatch.setattr("api.scrapers.matches.get_http_client", lambda: client)
    monkeypatch.setattr("api.scrapers.matches.fetch_with_retries", fake_fetch_with_retries)
    monkeypatch.setattr("api.scrapers.matches.LIVE_DETAIL_FETCH_CONCURRENCY", 2)
    monkeypatch.setattr("api.scrapers.matches.LIVE_DETAIL_FETCH_TIMEOUT", 7)

    data = await vlr_live_score()

    assert max_active_fetches <= 2
    assert [segment["match_page"] for segment in data["data"]["segments"]] == [
        "https://www.vlr.gg/101",
        "https://www.vlr.gg/102",
        "https://www.vlr.gg/103",
    ]
    timed_out_segment = data["data"]["segments"][1]
    assert timed_out_segment["team1_logo"] == ""
    assert timed_out_segment["team2_logo"] == ""
    assert timed_out_segment["current_map"] == "Unknown"
    assert timed_out_segment["map_number"] == "Unknown"
    cache_manager.clear_all()


def _results_html():
    return HTMLParser((Path(__file__).parent / "fixtures" / "results_page.html").read_text())


def test_results_page_includes_timestamp_event_and_series():
    # The page labels are rendered in the requester's zone; use the cached offset (+9h).
    set_display_offset(timedelta(hours=9))

    results = _parse_results_page(_results_html(), 1)

    assert len(results) == 2
    first = results[0]
    # 10:30 AM on Thu, December 3, 2026 at UTC+9
    assert first["unix_timestamp"] == "2026-12-03 01:30:00"
    assert first["match_event"] == "VCT 2027: America Kickoff - North America Qualifier Playoffs"
    assert first["match_series"] == "Playoffs \u2013Lower Round 1"
    # existing fields unchanged
    assert first["team1"] == "Wildcard"
    assert first["score1"] == "0"
    assert first["team2"] == "Shopify Rebellion Black"
    assert first["score2"] == "2"
    assert first["tournament_name"] == "VCT 2027: America Kickoff - North America Qualifier Playoffs"
    assert first["round_info"] == "Playoffs -Lower Round 1"
    assert first["time_completed"] == "3h 32m ago"
    # second item: same date label, its own time (8:00 PM)
    assert results[1]["unix_timestamp"] == "2026-12-03 11:00:00"


def test_results_page_uses_the_date_label_above_each_item():
    # selectolax returns comma-selector matches grouped by selector, not in document order
    set_display_offset(timedelta(hours=9))
    html = (Path(__file__).parent / "fixtures" / "results_page.html").read_text()
    second = '<a href="/796766/'
    html = html.replace(
        second,
        '</div><div class="wf-label mod-large">Wed, December 2, 2026</div><div class="wf-card">' + second,
    )

    results = _parse_results_page(HTMLParser(html), 1)

    assert [r["unix_timestamp"] for r in results] == ["2026-12-03 01:30:00", "2026-12-02 11:00:00"]


def test_results_page_without_offset_or_fallback_zone_gives_empty_timestamp():
    results = _parse_results_page(_results_html(), 1)
    assert [r["unix_timestamp"] for r in results] == ["", ""]


def test_results_page_uses_env_fallback_zone_when_not_calibrated(monkeypatch):
    monkeypatch.setattr("utils.html_parsers.VLR_DISPLAY_TIMEZONE", "Asia/Seoul")
    results = _parse_results_page(_results_html(), 1)
    assert results[0]["unix_timestamp"] == "2026-12-03 01:30:00"


def _upcoming_item(time_text, eta, href="/1"):
    return (
        f'<a href="{href}" class="wf-module-item match-item">'
        f'<div class="match-item-time">{time_text}</div>'
        '<div class="match-item-vs"><div class="match-item-vs-team"><div class="match-item-vs-team-name">A</div></div>'
        '<div class="match-item-vs-team"><div class="match-item-vs-team-name">B</div></div></div>'
        f'<div class="match-item-eta"><div class="ml mod-upcoming"><div class="ml-eta">{eta}</div></div></div>'
        '</a>'
    )


def _upcoming_html(items):
    return HTMLParser(
        '<html><div class="wf-label mod-large">Thu, December 3, 2026 <span class="wf-tag">Today</span></div>'
        '<div class="wf-card">' + "".join(items) + "</div></html>"
    )


def test_upcoming_page_calibrates_offset_and_uses_label_time(monkeypatch):
    now = datetime(2026, 12, 3, 5, 4, tzinfo=timezone.utc)
    # 05:04Z + 1h 56m = 07:00Z; label 4:00 PM => +9h. Second: 05:04Z + 3h 56m = 09:00Z; 6:00 PM.
    html = _upcoming_html([_upcoming_item("4:00 PM", "1h 56m"), _upcoming_item("6:00 PM", "3h 56m")])
    monkeypatch.setattr("utils.html_parsers.datetime", _FrozenDatetime(now))

    results = _parse_upcoming_page(html, 1)

    assert get_display_offset()[0] == timedelta(hours=9)
    assert [r["unix_timestamp"] for r in results] == ["2026-12-03 07:00:00", "2026-12-03 09:00:00"]


class _FrozenDatetime:
    """Stand-in for the datetime class in utils.html_parsers with a fixed now()."""

    def __init__(self, now):
        self._now = now

    def now(self, tz=None):
        return self._now.astimezone(tz) if tz else self._now

    def __getattr__(self, name):
        return getattr(datetime, name)

    def __call__(self, *args, **kwargs):
        return datetime(*args, **kwargs)


def test_calibrate_half_hour_zone_with_today_label():
    now = datetime(2026, 12, 3, 5, 4, tzinfo=timezone.utc)
    # India +5:30: 05:04Z + 2h 56m = 08:00Z = 1:30 PM local
    entries = [("Thu, December 3, 2026 \n Today", "1:30 PM", "2h 56m")]
    assert calibrate_display_offset(entries, now) == timedelta(hours=5, minutes=30)


def test_calibrate_ignores_far_and_unusable_items_and_takes_median():
    now = datetime(2026, 12, 3, 5, 4, tzinfo=timezone.utc)
    entries = [
        ("Thu, December 3, 2026", "4:00 PM", "1h 56m"),   # +9h
        ("Thu, December 3, 2026", "6:00 PM", "3h 56m"),   # +9h
        ("Thu, December 3, 2026", "11:00 PM", "7h 56m"),  # +10h outlier
        ("Fri, December 4, 2026", "4:00 PM", "1d 9h"),    # >= 1 day: ignored
        ("Thu, December 3, 2026", "TBD", "1h"),           # no time: ignored
        ("Thu, December 3, 2026", "4:00 PM", "LIVE"),     # no countdown: ignored
    ]
    assert calibrate_display_offset(entries, now) == timedelta(hours=9)
    assert calibrate_display_offset(entries[3:], now) is None


def test_upcoming_page_without_usable_items_keeps_no_offset():
    html = _upcoming_html([_upcoming_item("TBD", "LIVE")])
    _parse_upcoming_page(html, 1)
    assert get_display_offset() is None


@pytest.mark.anyio
async def test_results_bootstrap_calibrates_from_matches_page(monkeypatch):
    from api.scrapers.matches import _calibrate_from_upcoming_page

    now = datetime(2026, 12, 3, 5, 4, tzinfo=timezone.utc)
    page = (
        '<html><div class="wf-label mod-large">Thu, December 3, 2026\n<span>Today</span></div>'
        '<div class="wf-card">' + _upcoming_item("4:00 PM", "1h 56m") + "</div></html>"
    )
    requested = []

    async def fake_fetch(url, **kwargs):
        requested.append(url)
        return FakeResponse(200, page)

    monkeypatch.setattr("api.scrapers.matches.fetch_with_retries", fake_fetch)
    monkeypatch.setattr("api.scrapers.matches.get_http_client", lambda: None)
    monkeypatch.setattr("utils.html_parsers.datetime", _FrozenDatetime(now))

    await _calibrate_from_upcoming_page(30)

    assert requested == ["https://www.vlr.gg/matches"]
    assert get_display_offset()[0] == timedelta(hours=9)


def test_parse_match_timestamp_prefers_label_over_eta():
    set_display_offset(timedelta(hours=9))
    # eta "2h" is deliberately inconsistent with the 4:00 PM label: label must win
    item = _upcoming_html([_upcoming_item("4:00 PM", "2h")]).css_first("a.wf-module-item")
    assert parse_match_timestamp(item, "Thu, December 3, 2026 Today") == "2026-12-03 07:00:00"


def test_parse_match_timestamp_falls_back_to_eta_without_offset(monkeypatch):
    now = datetime(2026, 12, 3, 5, 4, tzinfo=timezone.utc)
    monkeypatch.setattr("utils.html_parsers.datetime", _FrozenDatetime(now))
    item = _upcoming_html([_upcoming_item("4:00 PM", "2h")]).css_first("a.wf-module-item")
    assert parse_match_timestamp(item, "Thu, December 3, 2026") == "2026-12-03 07:04:00"


def test_invalid_env_timezone_does_not_drop_items(monkeypatch):
    monkeypatch.setattr("utils.html_parsers.VLR_DISPLAY_TIMEZONE", "Not/AZone")
    results = _parse_results_page(_results_html(), 1)
    assert len(results) == 2
    assert [r["unix_timestamp"] for r in results] == ["", ""]
    upcoming = _parse_upcoming_page(_upcoming_html([_upcoming_item("TBD", "5h")]), 1)
    assert len(upcoming) == 1


@pytest.mark.anyio
async def test_results_remeasure_offset_when_older_than_results_ttl(monkeypatch):
    from api.scrapers import matches
    from utils.constants import CACHE_TTL_RESULTS

    calls = []

    async def fake_calibrate(timeout):
        calls.append(timeout)

    async def fake_scrape(**kwargs):
        return []

    monkeypatch.setattr(matches, "_calibrate_from_upcoming_page", fake_calibrate)
    monkeypatch.setattr(matches, "scrape_multiple_pages", fake_scrape)

    fresh = datetime.now(timezone.utc)
    stale = fresh - timedelta(seconds=CACHE_TTL_RESULTS + 5)
    for measured_at, expected_calls in ((fresh, 0), (stale, 1)):
        cache_manager.clear_all()
        calls.clear()
        set_display_offset(timedelta(hours=9), measured_at)
        await matches.vlr_match_results()
        assert len(calls) == expected_calls
