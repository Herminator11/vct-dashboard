from pathlib import Path

import pytest
from fastapi import HTTPException

from api.scrapers.events import vlr_event_teams, vlr_events
from utils.cache_manager import cache_manager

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
