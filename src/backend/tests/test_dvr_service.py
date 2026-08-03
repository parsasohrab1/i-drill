"""
Unit tests for DVR (Data Validation & Reconciliation) Service

NOTE: This file replaces a previous version whose tests called methods that never
existed on the real ``DVRService`` class (e.g. ``validate_sensor_data``,
``reconcile_data``, ``detect_anomalies``, ``calculate_quality_metrics``,
``calculate_completeness``). Running the old file showed 9/10 tests failing with
``AttributeError``. The tests below exercise the service's actual public API:
``process_record``, ``get_recent_stats``, ``get_anomaly_snapshot``,
``evaluate_record_anomaly``, ``get_history``, ``update_history_entry``,
``delete_history_entry``, ``export_history_csv``, ``export_history_pdf`` and the
internal helpers ``_persist_history``, ``_history_to_dict``, ``_db_ready``.

All DB access and the ``processing.*`` helper functions imported by
``services.dvr_service`` are mocked so these tests do not require a live
database/Kafka/MLflow stack.
"""
from contextlib import contextmanager
from unittest.mock import MagicMock, Mock, patch

import pytest

from services.dvr_service import DVRService


@contextmanager
def _session_scope_returning(session):
    """Helper that mimics DatabaseManager.session_scope() as a context manager."""
    yield session


@pytest.fixture
def service():
    """Create a DVRService instance with a mocked db_manager."""
    svc = DVRService()
    svc.db_manager = MagicMock()
    svc.db_manager._initialized = True
    return svc


@pytest.fixture
def not_ready_service():
    """DVRService whose db_manager is not initialized."""
    svc = DVRService()
    svc.db_manager = MagicMock()
    svc.db_manager._initialized = False
    return svc


class TestDVRServiceInitialization:
    def test_init(self):
        svc = DVRService()
        assert svc is not None
        assert svc.db_manager is not None

    def test_db_ready_true(self, service):
        assert service._db_ready() is True

    def test_db_ready_false(self, not_ready_service):
        assert not_ready_service._db_ready() is False

    def test_db_ready_missing_attribute(self):
        svc = DVRService()
        svc.db_manager = object()  # no _initialized attribute at all
        assert svc._db_ready() is False


class TestProcessRecord:
    """Tests for DVRService.process_record"""

    def test_process_record_invalid_persists_and_returns_failure(self, service):
        record = {"rig_id": "RIG_01", "value": 500}  # out of range per run_statistical_checks

        with patch(
            "services.dvr_service.run_statistical_checks",
            return_value=(False, "Value 500 is out of the valid range (0-100)."),
        ) as mock_checks, patch.object(
            service, "_persist_history", return_value=42
        ) as mock_persist:
            result = service.process_record(record, source="unit-test")

        mock_checks.assert_called_once()
        mock_persist.assert_called_once()
        persist_kwargs = mock_persist.call_args.kwargs
        assert persist_kwargs["is_valid"] is False
        assert persist_kwargs["status"] == "invalid"

        assert result["success"] is False
        assert result["processed_record"] is None
        assert result["history_id"] == 42
        assert "out of the valid range" in result["message"]

    def test_process_record_valid_with_anomaly_detected(self, service):
        record = {"rig_id": "RIG_01", "value": 50}

        with patch(
            "services.dvr_service.run_statistical_checks", return_value=(True, "Data is valid.")
        ), patch(
            "services.dvr_service.reconcile_data", side_effect=lambda r: {**r, "status": "OK"}
        ), patch(
            "services.dvr_service.get_history_for_anomaly", return_value=({"value": [1, 2, 3]}, ["value"])
        ), patch(
            "services.dvr_service.flag_anomaly", return_value={"value": 50, "Anomaly": True}
        ), patch.object(
            service, "_persist_history", return_value=7
        ) as mock_persist:
            result = service.process_record(record)

        assert result["success"] is True
        assert result["processed_record"]["status"] == "OK"
        assert result["anomaly_flag"] is True
        assert result["history_id"] == 7
        persist_kwargs = mock_persist.call_args.kwargs
        assert persist_kwargs["status"] == "processed"
        assert persist_kwargs["anomaly_flag"] is True

    def test_process_record_anomaly_evaluation_failure_is_best_effort(self, service):
        """If anomaly evaluation raises, processing should still succeed with anomaly_flag False."""
        record = {"rig_id": "RIG_01", "value": 50}

        with patch(
            "services.dvr_service.run_statistical_checks", return_value=(True, "Data is valid.")
        ), patch(
            "services.dvr_service.reconcile_data", side_effect=lambda r: r
        ), patch(
            "services.dvr_service.get_history_for_anomaly", side_effect=RuntimeError("history unavailable")
        ), patch.object(
            service, "_persist_history", return_value=1
        ):
            result = service.process_record(record)

        assert result["success"] is True
        assert result["anomaly_flag"] is False

    def test_process_record_unexpected_exception_returns_error(self, service):
        record = {"rig_id": "RIG_01", "value": 50}

        with patch(
            "services.dvr_service.run_statistical_checks", side_effect=ValueError("boom")
        ), patch.object(
            service, "_persist_history", return_value=99
        ) as mock_persist:
            result = service.process_record(record)

        assert result["success"] is False
        assert result["message"] == "boom"
        assert result["history_id"] == 99
        persist_kwargs = mock_persist.call_args.kwargs
        assert persist_kwargs["status"] == "error"

    def test_process_record_does_not_mutate_caller_dict_reference(self, service):
        """process_record copies the incoming record before mutating it downstream."""
        record = {"rig_id": "RIG_01", "value": 50}
        original = dict(record)

        with patch(
            "services.dvr_service.run_statistical_checks", return_value=(True, "Data is valid.")
        ), patch(
            "services.dvr_service.reconcile_data", side_effect=lambda r: {**r, "extra": True}
        ), patch(
            "services.dvr_service.get_history_for_anomaly", return_value=({}, [])
        ), patch(
            "services.dvr_service.flag_anomaly", return_value={"Anomaly": False}
        ), patch.object(service, "_persist_history", return_value=1):
            service.process_record(record)

        assert record == original


class TestGetRecentStats:
    def test_db_ready_with_entries_computes_summary(self, service):
        entries = [
            {"status": "processed", "rig_id": "RIG_01", "is_valid": True, "reason": None},
            {"status": "invalid", "rig_id": "RIG_02", "is_valid": False, "reason": "bad value"},
        ]
        with patch.object(service, "get_history", return_value=entries):
            result = service.get_recent_stats(limit=10)

        assert result["success"] is True
        summary = result["summary"]
        assert summary["count"] == 2
        assert summary["processed"] == 1
        assert summary["invalid"] == 1
        assert summary["rig_ids"] == ["RIG_01", "RIG_02"]
        assert summary["recent_invalid_reasons"] == ["bad value"]

    def test_db_ready_but_no_entries_falls_back_to_dataframe(self, service):
        import pandas as pd

        df = pd.DataFrame(
            [{"rig_id": "RIG_01", "depth": 100.0}, {"rig_id": "RIG_01", "depth": 101.0}]
        )
        with patch.object(service, "get_history", return_value=[]), patch(
            "services.dvr_service.get_last_n_rows", return_value=df
        ):
            result = service.get_recent_stats(limit=10)

        assert result["success"] is True
        assert result["summary"]["count"] == 2
        assert "depth" in result["summary"]["averages"]

    def test_db_not_ready_uses_dataframe_and_empty_returns_failure(self, not_ready_service):
        import pandas as pd

        with patch("services.dvr_service.get_last_n_rows", return_value=pd.DataFrame()):
            result = not_ready_service.get_recent_stats(limit=5)

        assert result["success"] is False
        assert result["summary"] == {}
        assert "No DVR data available" in result["message"]

    def test_exception_is_handled_gracefully(self, service):
        with patch.object(service, "get_history", side_effect=RuntimeError("db down")):
            result = service.get_recent_stats()

        assert result["success"] is False
        assert result["message"] == "db down"


class TestAnomalySnapshotAndEvaluation:
    def test_get_anomaly_snapshot_success(self, service):
        with patch(
            "services.dvr_service.get_history_for_anomaly",
            return_value=({"value": [1, 2], "depth": [1, 2, 3]}, ["value", "depth"]),
        ):
            result = service.get_anomaly_snapshot(history_size=50)

        assert result["success"] is True
        assert result["numeric_columns"] == ["value", "depth"]
        assert result["history_sizes"] == {"value": 2, "depth": 3}

    def test_get_anomaly_snapshot_handles_exception(self, service):
        with patch(
            "services.dvr_service.get_history_for_anomaly", side_effect=RuntimeError("nope")
        ):
            result = service.get_anomaly_snapshot()

        assert result["success"] is False
        assert result["numeric_columns"] == []
        assert result["history_sizes"] == {}
        assert result["message"] == "nope"

    def test_evaluate_record_anomaly_success(self, service):
        record = {"rig_id": "RIG_01", "value": 50}
        with patch(
            "services.dvr_service.get_history_for_anomaly", return_value=({}, [])
        ), patch(
            "services.dvr_service.flag_anomaly", return_value={**record, "Anomaly": False}
        ):
            result = service.evaluate_record_anomaly(record)

        assert result["success"] is True
        assert result["record"]["Anomaly"] is False

    def test_evaluate_record_anomaly_handles_exception(self, service):
        with patch(
            "services.dvr_service.get_history_for_anomaly", side_effect=RuntimeError("fail")
        ):
            result = service.evaluate_record_anomaly({"value": 1})

        assert result["success"] is False
        assert result["record"] is None
        assert result["message"] == "fail"


class TestHistoryCrud:
    def test_get_history_when_db_not_ready_returns_empty_list(self, not_ready_service):
        assert not_ready_service.get_history() == []

    def test_get_history_applies_filters_and_converts_entries(self, service):
        mock_entry = MagicMock()
        mock_entry.id = 1
        mock_entry.rig_id = "RIG_01"
        mock_entry.raw_record = {"a": 1}
        mock_entry.reconciled_record = {"a": 1}
        mock_entry.is_valid = True
        mock_entry.reason = None
        mock_entry.anomaly_flag = False
        mock_entry.anomaly_details = None
        mock_entry.status = "processed"
        mock_entry.notes = None
        mock_entry.source = "api"
        mock_entry.created_at = None
        mock_entry.updated_at = None

        mock_query = MagicMock()
        mock_query.filter.return_value = mock_query
        mock_query.order_by.return_value = mock_query
        mock_query.limit.return_value = mock_query
        mock_query.all.return_value = [mock_entry]

        mock_session = MagicMock()
        mock_session.query.return_value = mock_query
        service.db_manager.session_scope = Mock(
            side_effect=lambda: _session_scope_returning(mock_session)
        )

        result = service.get_history(limit=10, rig_id="RIG_01", status="processed")

        assert len(result) == 1
        assert result[0]["id"] == 1
        assert result[0]["rig_id"] == "RIG_01"
        # filter() called once for rig_id and once for status
        assert mock_query.filter.call_count == 2

    def test_get_history_handles_exception(self, service):
        service.db_manager.session_scope = Mock(side_effect=RuntimeError("connection lost"))
        assert service.get_history() == []

    def test_update_history_entry_when_db_not_ready_returns_none(self, not_ready_service):
        assert not_ready_service.update_history_entry(1, {"status": "reviewed"}) is None

    def test_update_history_entry_not_found_returns_none(self, service):
        mock_query = MagicMock()
        mock_query.filter.return_value = mock_query
        mock_query.first.return_value = None
        mock_session = MagicMock()
        mock_session.query.return_value = mock_query
        service.db_manager.session_scope = Mock(
            side_effect=lambda: _session_scope_returning(mock_session)
        )

        assert service.update_history_entry(999, {"status": "reviewed"}) is None

    def test_update_history_entry_updates_status_and_notes(self, service):
        mock_entry = MagicMock()
        mock_entry.id = 5
        mock_entry.rig_id = "RIG_01"
        mock_entry.raw_record = {}
        mock_entry.reconciled_record = {}
        mock_entry.anomaly_flag = False
        mock_entry.anomaly_details = None
        mock_entry.notes = None
        mock_entry.source = "api"
        mock_entry.created_at = None
        mock_entry.updated_at = None
        mock_entry.is_valid = True
        mock_entry.reason = None

        mock_query = MagicMock()
        mock_query.filter.return_value = mock_query
        mock_query.first.return_value = mock_entry
        mock_session = MagicMock()
        mock_session.query.return_value = mock_query
        service.db_manager.session_scope = Mock(
            side_effect=lambda: _session_scope_returning(mock_session)
        )

        result = service.update_history_entry(5, {"status": "reviewed", "notes": "looks fine"})

        assert mock_entry.status == "reviewed"
        assert mock_entry.notes == "looks fine"
        assert result["id"] == 5

    def test_delete_history_entry_when_db_not_ready_returns_false(self, not_ready_service):
        assert not_ready_service.delete_history_entry(1) is False

    def test_delete_history_entry_not_found_returns_false(self, service):
        mock_query = MagicMock()
        mock_query.filter.return_value = mock_query
        mock_query.first.return_value = None
        mock_session = MagicMock()
        mock_session.query.return_value = mock_query
        service.db_manager.session_scope = Mock(
            side_effect=lambda: _session_scope_returning(mock_session)
        )

        assert service.delete_history_entry(123) is False

    def test_delete_history_entry_found_deletes_and_returns_true(self, service):
        mock_entry = MagicMock()
        mock_query = MagicMock()
        mock_query.filter.return_value = mock_query
        mock_query.first.return_value = mock_entry
        mock_session = MagicMock()
        mock_session.query.return_value = mock_query
        service.db_manager.session_scope = Mock(
            side_effect=lambda: _session_scope_returning(mock_session)
        )

        assert service.delete_history_entry(5) is True
        mock_session.delete.assert_called_once_with(mock_entry)

    def test_delete_history_entry_handles_exception(self, service):
        service.db_manager.session_scope = Mock(side_effect=RuntimeError("db error"))
        assert service.delete_history_entry(5) is False


class TestPersistHistory:
    def test_persist_history_when_db_not_ready_returns_none(self, not_ready_service):
        result = not_ready_service._persist_history(
            raw_record={"rig_id": "RIG_01"},
            reconciled_record=None,
            is_valid=False,
            reason="bad",
            status="invalid",
            anomaly_flag=False,
            anomaly_details=None,
            source="api",
        )
        assert result is None

    def test_persist_history_handles_exception_gracefully(self, service):
        service.db_manager.session_scope = Mock(side_effect=RuntimeError("db down"))
        result = service._persist_history(
            raw_record={"rig_id": "RIG_01"},
            reconciled_record=None,
            is_valid=True,
            reason="ok",
            status="processed",
            anomaly_flag=False,
            anomaly_details=None,
            source="api",
        )
        assert result is None


class TestExportHistory:
    def test_export_history_csv_returns_none_when_no_history(self, service):
        with patch.object(service, "get_history", return_value=[]):
            assert service.export_history_csv() is None

    def test_export_history_csv_produces_bytes(self, service):
        history = [
            {
                "id": 1,
                "rig_id": "RIG_01",
                "status": "processed",
                "is_valid": True,
                "reason": None,
                "created_at": "2026-01-01T00:00:00",
                "raw_record": {"a": 1},
                "reconciled_record": {"a": 1},
                "anomaly_details": None,
            }
        ]
        with patch.object(service, "get_history", return_value=history):
            csv_bytes = service.export_history_csv()

        assert isinstance(csv_bytes, bytes)
        assert b"RIG_01" in csv_bytes

    def test_export_history_pdf_returns_none_when_no_history(self, service):
        with patch.object(service, "get_history", return_value=[]):
            assert service.export_history_pdf() is None

    def test_export_history_pdf_produces_bytes(self, service):
        pytest.importorskip("reportlab")
        history = [
            {
                "id": 1,
                "rig_id": "RIG_01",
                "status": "processed",
                "is_valid": True,
                "reason": None,
                "created_at": "2026-01-01T00:00:00",
            }
        ]
        with patch.object(service, "get_history", return_value=history):
            pdf_bytes = service.export_history_pdf()

        assert isinstance(pdf_bytes, bytes)
        assert pdf_bytes.startswith(b"%PDF")


class TestHistoryToDict:
    def test_history_to_dict_serializes_datetimes(self, service):
        from datetime import datetime

        mock_entry = MagicMock()
        mock_entry.id = 1
        mock_entry.rig_id = "RIG_01"
        mock_entry.raw_record = {"a": 1}
        mock_entry.reconciled_record = {"a": 1}
        mock_entry.is_valid = True
        mock_entry.reason = None
        mock_entry.anomaly_flag = False
        mock_entry.anomaly_details = None
        mock_entry.status = "processed"
        mock_entry.notes = None
        mock_entry.source = "api"
        mock_entry.created_at = datetime(2026, 1, 1, 12, 0, 0)
        mock_entry.updated_at = None

        result = service._history_to_dict(mock_entry)

        assert result["created_at"] == "2026-01-01T12:00:00"
        assert result["updated_at"] is None
        assert result["id"] == 1
