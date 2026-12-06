from datetime import timedelta
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from api.scrapers.events import vlr_event_matches, vlr_event_teams, vlr_events
from utils import html_parsers
from utils.cache_manager import cache_manager
from utils.html_parsers import set_display_offset

FIXTURES = Path(__file__).parent / "fixtures"


class FakeResponse:
    def __init__(self, status_code: int, text: str = "<html></html>"):
        self.status_code = status_code
        self.text = text


class FakeAsyncClient:
    def __init__(self, response: FakeResponse):
        self.response = response
        self.calls: list[tuple[str, int | None]] = []

    async def get(self, url: str, timeout=None):
        self.calls.append((url, timeout))
        return self.response


@pytest.fixture(autouse=True)
def clear_cache():
    cache_manager.clear_all()
    yield
    cache_manager.clear_all()


@pytest.mark.anyio
async def test_event_teams_parses_id_name_logo(monkeypatch):
    html = (FIXTURES / "event_teams.html").read_text()
    client = FakeAsyncClient(FakeResponse(200, html))
    monkeypatch.setattr("api.scrapers.events.get_http_client", lambda: client)

    result = await vlr_event_teams("3175")

    assert client.calls[0][0] == "https://www.vlr.gg/event/3175"
    assert result["data"]["status"] == 200
    assert result["data"]["segments"] == [
        {"id": "23988", "name": "4112", "logo": "https://owcdn.net/img/6b0d67e7e5bd3.png"},
        {"id": "24745", "name": "1 TRY", "logo": None},
        {"id": "24746", "name": "1MPERIA", "logo": None},
    ]


@pytest.mark.anyio
async def test_event_teams_raises_for_upstream_404(monkeypatch):
    client = FakeAsyncClient(FakeResponse(404))
    monkeypatch.setattr("api.scrapers.events.get_http_client", lambda: client)

    with pytest.raises(HTTPException) as exc_info:
        await vlr_event_teams("999")

    assert exc_info.value.status_code == 404


@pytest.mark.anyio
async def test_events_list_includes_event_id(monkeypatch):
    html = """
    <div><div class="wf-label mod-large mod-upcoming">Upcoming</div>
    <a class="wf-card mod-flex event-item" href="/event/3175/open-qualifier">
      <div class="event-item-title">Open Qualifier</div>
    </a></div>
    """
    client = FakeAsyncClient(FakeResponse(200, html))
    monkeypatch.setattr("api.scrapers.events.get_http_client", lambda: client)

    result = await vlr_events(upcoming=True, completed=False)

    assert result["data"]["segments"][0]["id"] == "3175"


@pytest.mark.anyio
async def test_vlr_event_matches_pairs_each_match_with_its_date(monkeypatch):
    def item(match_id):
        return (
            f'<a class="wf-module-item match-item" href="/{match_id}/a-vs-b">'
            '<div class="match-item-time">10:00 AM</div>'
            '<div class="ml-status">Completed</div></a>'
        )

    html = (
        '<div class="wf-label mod-large">Mon, May 18, 2026\n<span>Today</span></div>'
        f'<div class="wf-card">{item(1)}</div>'
        '<div class="wf-label mod-large">Tue, May 19, 2026</div>'
        f'<div class="wf-card">{item(2)}</div>'
    )

    async def fake_fetch(url, **kwargs):
        return SimpleNamespace(text=html, status_code=200)

    async def no_calibration(timeout):
        set_display_offset(timedelta(hours=2))

    monkeypatch.setattr("api.scrapers.events.fetch_with_retries", fake_fetch)
    monkeypatch.setattr("api.scrapers.events._calibrate_from_upcoming_page", no_calibration)
    cache_manager.clear_all()

    segments = (await vlr_event_matches("1"))["data"]["segments"]

    assert [(m["match_id"], m["date"], m["unix_timestamp"]) for m in segments] == [
        ("1", "Mon, May 18, 2026", "2026-05-18 08:00:00"),
        ("2", "Tue, May 19, 2026", "2026-05-19 08:00:00"),
    ]


def test_display_offset_survives_a_restart():
    set_display_offset(timedelta(hours=9))
    html_parsers._display_offset = None
    html_parsers.restore_display_offset()
    assert html_parsers.get_display_offset()[0] == timedelta(hours=9)
