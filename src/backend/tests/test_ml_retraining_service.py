"""
Unit tests for MLRetrainingService (services/ml_retraining_service.py).

This service had no dedicated test file before this pass. It wraps an
APScheduler BackgroundScheduler and an (optional) MLflow-backed
TrainingPipelineService. These tests mock the scheduler and the training
pipeline so no real cron jobs, MLflow server, or training run is triggered.
"""
import os
from unittest.mock import MagicMock, Mock, patch

import pytest

import services.ml_retraining_service as ml_retraining_module
from services.ml_retraining_service import MLRetrainingService


@pytest.fixture
def disabled_service():
    """Service constructed with MLflow marked unavailable (no scheduler/training)."""
    with patch.object(ml_retraining_module, "MLFLOW_AVAILABLE", False):
        service = MLRetrainingService()
    return service


@pytest.fixture
def enabled_service():
    """
    Service constructed with MLflow marked available, auto-retraining enabled,
    and a mocked TrainingPipelineService / BackgroundScheduler so no real jobs
    are scheduled.
    """
    mock_training_service = MagicMock()
    mock_scheduler_instance = MagicMock()

    with patch.object(ml_retraining_module, "MLFLOW_AVAILABLE", True), patch.object(
        ml_retraining_module, "TrainingPipelineService", return_value=mock_training_service
    ), patch.object(
        ml_retraining_module, "BackgroundScheduler", return_value=mock_scheduler_instance
    ), patch.dict(
        os.environ, {"ENABLE_AUTO_RETRAINING": "true"}
    ):
        service = MLRetrainingService()

    service._mock_scheduler = mock_scheduler_instance  # stash for assertions
    return service


class TestInitialization:
    def test_disabled_when_mlflow_unavailable(self, disabled_service):
        assert disabled_service.enabled is False
        assert disabled_service.training_service is None
        assert disabled_service.scheduler is None

    def test_disabled_by_default_env_var(self):
        """When ENABLE_AUTO_RETRAINING is not set, the service should not schedule jobs."""
        mock_training_service = MagicMock()
        with patch.object(ml_retraining_module, "MLFLOW_AVAILABLE", True), patch.object(
            ml_retraining_module, "TrainingPipelineService", return_value=mock_training_service
        ), patch.dict(os.environ, {}, clear=False):
            os.environ.pop("ENABLE_AUTO_RETRAINING", None)
            service = MLRetrainingService()

        assert service.enabled is False
        assert service.scheduler is None
        assert service.training_service is mock_training_service

    def test_enabled_sets_up_scheduler_with_cron_job(self, enabled_service):
        assert enabled_service.enabled is True
        assert enabled_service.scheduler is not None
        enabled_service.scheduler.add_job.assert_called_once()
        _, kwargs = enabled_service.scheduler.add_job.call_args
        assert kwargs["id"] == "daily_retraining"
        assert kwargs["replace_existing"] is True

    def test_training_service_init_failure_disables_service(self):
        with patch.object(ml_retraining_module, "MLFLOW_AVAILABLE", True), patch.object(
            ml_retraining_module,
            "TrainingPipelineService",
            side_effect=RuntimeError("mlflow connection failed"),
        ):
            service = MLRetrainingService()

        assert service.enabled is False


class TestStartStop:
    def test_start_does_nothing_when_disabled(self, disabled_service):
        disabled_service.start()  # should not raise
        assert disabled_service.scheduler is None

    def test_start_starts_scheduler_when_enabled(self, enabled_service):
        enabled_service.start()
        enabled_service.scheduler.start.assert_called_once()

    def test_start_handles_scheduler_exception(self, enabled_service):
        enabled_service.scheduler.start.side_effect = RuntimeError("already running")
        enabled_service.start()  # should not raise

    def test_stop_shuts_down_running_scheduler(self, enabled_service):
        enabled_service.scheduler.running = True
        enabled_service.stop()
        enabled_service.scheduler.shutdown.assert_called_once()

    def test_stop_does_nothing_when_scheduler_not_running(self, enabled_service):
        enabled_service.scheduler.running = False
        enabled_service.stop()
        enabled_service.scheduler.shutdown.assert_not_called()

    def test_stop_does_nothing_when_no_scheduler(self, disabled_service):
        disabled_service.stop()  # should not raise


class TestRetrainModels:
    def test_retrain_models_without_training_service_logs_and_returns(self, disabled_service):
        result = disabled_service.retrain_models()
        assert result is None

    def test_retrain_models_triggers_training_for_all_models(self, enabled_service):
        enabled_service.training_service.trigger_training.return_value = {
            "success": True,
            "run_id": "run-123",
        }

        results = enabled_service.retrain_models()

        assert enabled_service.training_service.trigger_training.call_count == 3
        assert len(results) == 3
        assert all(r["success"] is True for r in results)
        model_names = {r["model"] for r in results}
        assert model_names == {"rul_lstm", "rul_transformer", "rul_cnn_lstm"}

    def test_retrain_models_handles_per_model_failure(self, enabled_service):
        def side_effect(model_name, **kwargs):
            if model_name == "rul_transformer":
                raise RuntimeError("training crashed")
            return {"success": True, "run_id": "ok"}

        enabled_service.training_service.trigger_training.side_effect = side_effect

        results = enabled_service.retrain_models()

        by_name = {r["model"]: r for r in results}
        assert by_name["rul_lstm"]["success"] is True
        assert by_name["rul_transformer"]["success"] is False
        assert "training crashed" in by_name["rul_transformer"]["error"]
        assert by_name["rul_cnn_lstm"]["success"] is True


class TestRetrainModelOnDemand:
    def test_on_demand_without_training_service_returns_failure(self, disabled_service):
        result = disabled_service.retrain_model_on_demand("rul_lstm")
        assert result == {"success": False, "message": "Training service not available"}

    def test_on_demand_success(self, enabled_service):
        enabled_service.training_service.trigger_training.return_value = {
            "success": True,
            "run_id": "run-456",
        }

        result = enabled_service.retrain_model_on_demand("rul_lstm")

        assert result["success"] is True
        enabled_service.training_service.trigger_training.assert_called_once()
        _, kwargs = enabled_service.training_service.trigger_training.call_args
        assert kwargs["model_name"] == "rul_lstm"
        assert kwargs["experiment_name"] == "manual-retraining"

    def test_on_demand_handles_exception(self, enabled_service):
        enabled_service.training_service.trigger_training.side_effect = ValueError("bad model name")

        result = enabled_service.retrain_model_on_demand("unknown_model")

        assert result["success"] is False
        assert result["message"] == "bad model name"
