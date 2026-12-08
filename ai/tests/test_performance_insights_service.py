from datetime import UTC, datetime
from uuid import uuid4

import pytest
from pydantic import SecretStr

from app.core.dependencies.support_auth import SupportUser
from app.core.providers.exceptions import ProviderResponseError
from app.features.support.schemas.performance_intelligence import (
    SupportPerformanceIntelligenceQuery,
)
from app.features.support.services import performance_insights_service


@pytest.mark.anyio
async def test_empty_provider_summary_uses_deterministic_fallback(
    monkeypatch, caplog
):
    results = {
        "get_support_performance_insight_inputs": {
            "category_trends": [],
            "team_capacity": [],
        },
        "get_support_performance_intelligence": {
            "data_quality": {"tickets_observed": 1},
            "daily_history": [],
        },
    }

    class RPCResponse:
        def __init__(self, data):
            self.data = data

        def execute(self):
            return self

    class SupabaseClient:
        def schema(self, _schema):
            return self

        def rpc(self, name, _params):
            return RPCResponse(results[name])

    class Provider:
        async def generate(self, *_args, **_kwargs):
            raise ProviderResponseError("The provider returned an empty response.")

    monkeypatch.setattr(
        performance_insights_service,
        "get_supabase_user_client",
        lambda _token: SupabaseClient(),
    )
    monkeypatch.setattr(
        performance_insights_service,
        "get_ai_provider",
        lambda: Provider(),
    )

    user = SupportUser(
        id=uuid4(),
        email="admin@example.com",
        access_token=SecretStr("test-token"),
        role="admin",
        is_active=True,
    )
    query = SupportPerformanceIntelligenceQuery(
        start_at=datetime(2026, 1, 1, tzinfo=UTC),
        end_at=datetime(2026, 1, 2, tzinfo=UTC),
    )

    result = await performance_insights_service.get_support_performance_insights(
        user, query
    )

    assert "Observed 1 tickets" in result.executive_summary
    assert result.ai_model is None
    assert "AI provider returned an unusable performance summary" in caplog.text
    assert "AI provider unavailable for performance insight summary" not in caplog.text
