import pytest
from httpx import ASGITransport, AsyncClient

from main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def async_client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client


@pytest.fixture(autouse=True)
def _reset_display_offset(monkeypatch, tmp_path):
    from utils import html_parsers

    monkeypatch.setattr("utils.html_parsers.VLR_OFFSET_CACHE_FILE", str(tmp_path / "offset.json"))
    html_parsers.reset_display_offset()
    monkeypatch.setattr("utils.html_parsers.VLR_DISPLAY_TIMEZONE", "")
    yield
    html_parsers.reset_display_offset()
