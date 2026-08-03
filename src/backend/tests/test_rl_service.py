"""
Unit tests for the Reinforcement Learning service (services/rl_service.py).

This service was previously flagged as untested. In this environment the optional
``drilling_env`` package is not installed (``RL_AVAILABLE`` is False at import time)
and no MLflow server/registry is configured (``mlflow_service`` is ``None``), so the
tests below cover both:

1. The real "degraded"/fallback behaviour that runs in this environment today
   (RL environment unavailable, MLflow unavailable).
2. The "RL available" code paths, exercised by patching the module-level
   ``RL_AVAILABLE`` flag and injecting a mocked environment/policy — this avoids any
   dependency on a live DrillingEnv, MLflow server, or GPU/torch model files.

No live database, Kafka, or MLflow server is required to run this file.
"""
import time
from unittest.mock import MagicMock, Mock, patch

import numpy as np
import pytest

from services.rl_service import RLService, _PolicyWrapper


@pytest.fixture
def service():
    """A fresh RLService instance (RL env unavailable in this environment)."""
    return RLService()


class TestPolicyWrapper:
    def test_act_uses_predict_method_when_available(self):
        mock_model = MagicMock()
        mock_model.predict.return_value = (np.array([100000.0, 500.0, 2000.0]), None)
        wrapper = _PolicyWrapper(
            model=mock_model,
            action_size=3,
            action_bounds={
                "wob": {"min": 0.0, "max": 50000.0},
                "rpm": {"min": 0.0, "max": 300.0},
                "flow_rate": {"min": 0.0, "max": 1000.0},
            },
        )

        action = wrapper.act(np.zeros(8, dtype=np.float32))

        # All values should be clipped to their respective bounds
        assert action[0] == pytest.approx(50000.0)
        assert action[1] == pytest.approx(300.0)
        assert action[2] == pytest.approx(1000.0)

    def test_act_raises_when_torch_unavailable(self):
        wrapper = _PolicyWrapper(model=MagicMock(), action_size=3, action_bounds={})
        with patch("services.rl_service.TORCH_AVAILABLE", False):
            with pytest.raises(RuntimeError):
                wrapper.act(np.zeros(8, dtype=np.float32))

    def test_act_raises_on_wrong_action_size(self):
        mock_model = MagicMock()
        mock_model.predict.return_value = (np.array([1.0, 2.0]), None)  # only 2 values
        wrapper = _PolicyWrapper(model=mock_model, action_size=3, action_bounds={})

        with pytest.raises(ValueError):
            wrapper.act(np.zeros(8, dtype=np.float32))


class TestRLServiceDefaultsWhenUnavailable:
    """Behaviour when the RL environment package is not installed (current env)."""

    def test_init_falls_back_to_zero_observation(self, service):
        assert service._env is None
        assert service._current_observation.shape == (8,)
        assert "warning" in service._last_info

    def test_reset_without_env_returns_state(self, service):
        state = service.reset()
        assert state["observation"] == [0.0] * 8
        assert state["done"] is False

    def test_step_without_env_returns_warning(self, service):
        state = service.step({"wob": 1.0, "rpm": 1.0, "flow_rate": 1.0})
        assert state["warning"] == "RL environment not available"

    def test_auto_step_without_env_fails(self, service):
        result = service.auto_step()
        assert result["success"] is False
        assert result["message"] == "Policy mode is not set to auto"

    def test_get_config_reports_unavailable(self, service):
        config = service.get_config()
        assert config["available"] is False
        assert config["message"] == "Reinforcement learning environment unavailable"

    def test_load_policy_from_mlflow_without_mlflow_service(self, service):
        with patch("services.rl_service.mlflow_service", None):
            result = service.load_policy_from_mlflow("rl_policy")
        assert result["success"] is False
        assert result["message"] == "MLflow service not available"

    def test_load_policy_from_file_missing_file(self, service):
        result = service.load_policy_from_file("does_not_exist.pt")
        assert result["success"] is False
        assert "not found" in result["message"]

    def test_attach_policy_fails_without_env(self, service):
        result = service._attach_policy(MagicMock(), source="file", identifier="x", stage=None)
        assert result["success"] is False
        assert "RL environment not available" in result["message"]


class TestRLServiceWithMockedEnvironment:
    """Exercise the "happy path" logic by faking an available RL environment."""

    def _make_available_service(self):
        service = RLService()
        service._env = MagicMock()
        service._env.reset.return_value = np.ones(8, dtype=np.float32)
        service._env.max_episode_steps = 500
        service._current_observation = np.ones(8, dtype=np.float32)
        return service

    def test_reset_with_env_increments_episode_and_clears_history(self):
        service = self._make_available_service()
        service._history.append({"dummy": True})
        service._episode_index = 3

        with patch("services.rl_service.RL_AVAILABLE", True):
            state = service.reset(random_init=True)

        service._env.reset.assert_called_once_with(random_init=True)
        assert service._episode_index == 4
        assert service._history == []
        assert state["observation"] == [1.0] * 8

    def test_step_success_updates_state_and_history(self):
        service = self._make_available_service()
        service._env.step.return_value = (
            np.array([2.0] * 8, dtype=np.float32),
            1.5,
            False,
            {"note": "ok"},
        )

        with patch("services.rl_service.RL_AVAILABLE", True):
            result = service.step({"wob": 100.0, "rpm": 50.0, "flow_rate": 200.0})

        assert result["reward"] == pytest.approx(1.5)
        assert result["done"] is False
        assert result["action"] == {"wob": 100.0, "rpm": 50.0, "flow_rate": 200.0}
        assert len(service._history) == 1
        assert service._step_index == 1

    def test_step_when_episode_already_done_returns_warning(self):
        service = self._make_available_service()
        service._last_done = True

        with patch("services.rl_service.RL_AVAILABLE", True):
            result = service.step({"wob": 1.0, "rpm": 1.0, "flow_rate": 1.0})

        assert result["warning"] == "Episode finished. Reset environment to continue."
        service._env.step.assert_not_called()

    def test_get_history_respects_limit(self):
        service = self._make_available_service()
        service._history = [{"step": i} for i in range(10)]

        assert service.get_history(limit=3) == [{"step": 7}, {"step": 8}, {"step": 9}]
        assert service.get_history(limit=0) == []

    def test_get_config_reports_available(self):
        service = self._make_available_service()
        with patch("services.rl_service.RL_AVAILABLE", True):
            config = service.get_config()
        assert config["available"] is True
        assert config["max_episode_steps"] == 500
        assert "message" not in config


class TestPolicyLifecycle:
    def _make_available_service(self):
        service = RLService()
        service._env = MagicMock()
        service._current_observation = np.zeros(8, dtype=np.float32)
        return service

    def test_load_policy_from_mlflow_model_not_found(self):
        service = self._make_available_service()
        mock_mlflow = Mock()
        mock_mlflow.load_pytorch_model.return_value = None

        with patch("services.rl_service.mlflow_service", mock_mlflow):
            result = service.load_policy_from_mlflow("missing_model", stage="Staging")

        assert result["success"] is False
        assert "Failed to load model" in result["message"]

    def test_load_policy_from_mlflow_success_attaches_policy(self):
        service = self._make_available_service()
        mock_model = MagicMock()
        mock_mlflow = Mock()
        mock_mlflow.load_pytorch_model.return_value = mock_model

        with patch("services.rl_service.mlflow_service", mock_mlflow), patch(
            "services.rl_service.RL_AVAILABLE", True
        ):
            result = service.load_policy_from_mlflow("rl_policy", stage="Production")

        assert result["success"] is True
        assert service._policy_wrapper is not None
        assert service._policy_metadata["source"] == "mlflow"
        assert service._policy_metadata["identifier"] == "rl_policy"
        assert service._policy_metadata["loaded"] is True

    def test_load_policy_from_file_success_with_pt_extension(self, tmp_path):
        service = self._make_available_service()
        policy_file = tmp_path / "policy.pt"
        policy_file.write_bytes(b"not a real torchscript file")

        mock_model = MagicMock()
        with patch("services.rl_service.torch.jit.load", return_value=mock_model) as mock_load, patch(
            "services.rl_service.RL_AVAILABLE", True
        ):
            result = service.load_policy_from_file(str(policy_file))

        mock_load.assert_called_once()
        assert result["success"] is True
        assert service._policy_metadata["source"] == "file"

    def test_load_policy_from_file_handles_load_exception(self, tmp_path):
        service = self._make_available_service()
        policy_file = tmp_path / "policy.pt"
        policy_file.write_bytes(b"garbage")

        with patch("services.rl_service.torch.jit.load", side_effect=RuntimeError("bad file")):
            result = service.load_policy_from_file(str(policy_file))

        assert result["success"] is False
        assert "Failed to load policy file" in result["message"]

    def test_set_policy_mode_to_auto_without_policy_fails(self):
        service = self._make_available_service()
        result = service.set_policy_mode("auto")
        assert result["success"] is False
        assert "without loading a policy" in result["message"]

    def test_set_policy_mode_to_auto_with_policy_succeeds(self):
        service = self._make_available_service()
        service._policy_wrapper = MagicMock()
        service._policy_metadata["loaded"] = True

        result = service.set_policy_mode("auto", auto_interval_seconds=5.0)

        assert result["success"] is True
        assert service._policy_mode == "auto"
        assert service._auto_interval_seconds == 5.0

    def test_set_policy_mode_clamps_interval_to_minimum(self):
        service = self._make_available_service()
        service._policy_wrapper = MagicMock()
        service._policy_metadata["loaded"] = True

        service.set_policy_mode("auto", auto_interval_seconds=0.01)

        assert service._auto_interval_seconds >= 0.5

    def test_get_policy_status_converts_loaded_at_timestamp(self):
        service = self._make_available_service()
        service._policy_metadata["loaded_at"] = time.time()
        status = service.get_policy_status()
        assert isinstance(status["loaded_at"], str)
        assert "T" in status["loaded_at"]  # ISO format


class TestAutoStep:
    def _make_service_with_policy(self):
        service = RLService()
        service._env = MagicMock()
        service._env.step.return_value = (
            np.zeros(8, dtype=np.float32),
            0.0,
            False,
            {},
        )
        service._current_observation = np.zeros(8, dtype=np.float32)
        service._policy_wrapper = MagicMock()
        service._policy_wrapper.act.return_value = np.array([1.0, 2.0, 3.0], dtype=np.float32)
        service._policy_metadata["loaded"] = True
        service._policy_mode = "auto"
        return service

    def test_auto_step_success(self):
        service = self._make_service_with_policy()
        with patch("services.rl_service.RL_AVAILABLE", True):
            result = service.auto_step()

        assert result["success"] is True
        service._policy_wrapper.act.assert_called_once()
        service._env.step.assert_called_once()
        assert service._last_auto_step is not None

    def test_auto_step_throttled_when_called_too_soon(self):
        service = self._make_service_with_policy()
        with patch("services.rl_service.RL_AVAILABLE", True):
            first = service.auto_step()
            second = service.auto_step()

        assert first["success"] is True
        assert second["success"] is False
        assert "throttled" in second["message"]

    def test_auto_step_policy_exception_handled(self):
        service = self._make_service_with_policy()
        service._policy_wrapper.act.side_effect = RuntimeError("policy crashed")

        with patch("services.rl_service.RL_AVAILABLE", True):
            result = service.auto_step()

        assert result["success"] is False
        assert result["message"] == "policy crashed"

    def test_auto_step_when_episode_done_fails(self):
        service = self._make_service_with_policy()
        service._last_done = True

        with patch("services.rl_service.RL_AVAILABLE", True):
            result = service.auto_step()

        assert result["success"] is False
        assert "Reset environment" in result["message"]
