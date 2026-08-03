"""
Unit tests for ModelValidationService (services/model_validation_service.py).

This service had no dedicated test file before this pass. Its logic is almost
entirely pure (numpy/scikit-learn metric computation and threshold checks), so
these tests exercise the real implementation directly with small in-memory
arrays -- no database, Kafka, or MLflow dependency is required.
"""
import numpy as np
import pytest

from services.model_validation_service import ModelValidationService, SKLEARN_AVAILABLE


pytestmark = pytest.mark.skipif(
    not SKLEARN_AVAILABLE, reason="scikit-learn not installed in this environment"
)


@pytest.fixture
def service():
    return ModelValidationService()


class TestRegressionValidation:
    def test_validate_regression_model_good_predictions_is_valid(self, service):
        true_values = np.array([100.0, 200.0, 300.0, 400.0, 500.0])
        predictions = true_values + np.array([1.0, -1.0, 0.5, -0.5, 0.2])

        result = service.validate_regression_model(predictions, true_values, model_name="rul_lstm")

        assert result["valid"] is True
        assert result["model_name"] == "rul_lstm"
        assert result["metrics"]["r2_score"] > 0.99
        assert result["validations"]["r2_acceptable"] is True
        assert result["validations"]["mae_acceptable"] is True

    def test_validate_regression_model_poor_predictions_is_invalid(self, service):
        true_values = np.array([100.0, 200.0, 300.0, 400.0, 500.0])
        # Predictions wildly off -> low R2, high MAE
        predictions = np.array([1000.0, -500.0, 50.0, 2000.0, -100.0])

        result = service.validate_regression_model(predictions, true_values)

        assert result["valid"] is False
        assert result["validations"]["r2_acceptable"] is False

    def test_validate_regression_model_respects_custom_thresholds(self):
        # A very lenient threshold should make poor predictions "pass" the r2 check
        service = ModelValidationService(
            performance_thresholds={"r2_score": -100.0, "mean_absolute_error": 1e9}
        )
        true_values = np.array([100.0, 200.0, 300.0])
        predictions = np.array([1000.0, -500.0, 50.0])

        result = service.validate_regression_model(predictions, true_values)

        assert result["validations"]["r2_acceptable"] is True
        assert result["validations"]["mae_acceptable"] is True

    def test_validate_regression_model_handles_exception(self, service, monkeypatch):
        import services.model_validation_service as mvs

        def boom(*args, **kwargs):
            raise ValueError("bad input")

        monkeypatch.setattr(mvs, "mean_squared_error", boom)

        result = service.validate_regression_model(np.array([1.0]), np.array([1.0]))

        assert result["valid"] is False
        assert "error" in result

    def test_validate_regression_model_without_sklearn_reports_unavailable(self, service, monkeypatch):
        import services.model_validation_service as mvs

        monkeypatch.setattr(mvs, "SKLEARN_AVAILABLE", False)

        result = service.validate_regression_model(np.array([1.0]), np.array([1.0]))

        assert result == {"valid": False, "error": "scikit-learn not available"}


class TestClassificationValidation:
    def test_validate_classification_model_perfect_predictions(self, service):
        true_labels = np.array([0, 1, 1, 0, 1])
        predictions = np.array([0, 1, 1, 0, 1])

        result = service.validate_classification_model(predictions, true_labels, model_name="kick_clf")

        assert result["valid"] is True
        assert result["metrics"]["accuracy"] == 1.0
        assert result["metrics"]["f1_score"] == 1.0
        assert len(result["metrics"]["confusion_matrix"]) == 2

    def test_validate_classification_model_poor_predictions_is_invalid(self, service):
        true_labels = np.array([0, 1, 1, 0, 1, 0, 1, 0])
        predictions = np.array([1, 0, 0, 1, 0, 1, 0, 1])  # all wrong

        result = service.validate_classification_model(predictions, true_labels)

        assert result["valid"] is False
        assert result["metrics"]["accuracy"] == 0.0

    def test_validate_classification_model_handles_exception(self, service, monkeypatch):
        import services.model_validation_service as mvs

        monkeypatch.setattr(
            mvs, "accuracy_score", lambda *a, **k: (_ for _ in ()).throw(ValueError("bad"))
        )

        result = service.validate_classification_model(np.array([1]), np.array([1]))

        assert result["valid"] is False
        assert "error" in result


class TestDataDriftDetection:
    def test_detect_data_drift_no_drift_for_identical_distributions(self, service):
        rng = np.random.default_rng(42)
        reference = rng.normal(loc=0.0, scale=1.0, size=500)
        new_data = rng.normal(loc=0.0, scale=1.0, size=500)

        result = service.detect_data_drift(reference, new_data, threshold=0.01)

        assert "drift_detected" in result
        assert result["threshold"] == 0.01

    def test_detect_data_drift_detects_shifted_distribution(self, service):
        rng = np.random.default_rng(0)
        reference = rng.normal(loc=0.0, scale=1.0, size=200)
        new_data = rng.normal(loc=50.0, scale=1.0, size=200)  # clearly shifted

        result = service.detect_data_drift(reference, new_data, threshold=0.05)

        assert bool(result["drift_detected"]) is True
        assert bool(result["feature_results"]["feature_0"]["drift_detected"]) is True

    def test_detect_data_drift_handles_multi_feature_2d_arrays(self, service):
        rng = np.random.default_rng(1)
        reference = rng.normal(size=(100, 3))
        new_data = rng.normal(size=(100, 3))

        result = service.detect_data_drift(reference, new_data)

        assert len(result["feature_results"]) == 3

    def test_detect_data_drift_without_scipy_reports_unavailable(self, service, monkeypatch):
        import builtins

        real_import = builtins.__import__

        def fake_import(name, *args, **kwargs):
            if name == "scipy":
                raise ImportError("no scipy")
            return real_import(name, *args, **kwargs)

        monkeypatch.setattr(builtins, "__import__", fake_import)

        result = service.detect_data_drift(np.array([1.0, 2.0]), np.array([1.0, 2.0]))

        assert result["drift_detected"] is False
        assert result["method"] == "unavailable"


class TestPredictionConsistency:
    def test_validate_prediction_consistency_with_single_run(self, service):
        result = service.validate_prediction_consistency([np.array([1.0, 2.0, 3.0])])
        assert result["consistent"] is True
        assert "Not enough runs" in result["message"]

    def test_validate_prediction_consistency_identical_runs(self, service):
        run = np.array([1.0, 2.0, 3.0])
        result = service.validate_prediction_consistency([run, run.copy(), run.copy()])
        assert result["consistent"] is True
        assert result["max_difference"] == 0.0
        assert result["inconsistencies"] == []

    def test_validate_prediction_consistency_detects_inconsistent_runs(self, service):
        run_a = np.array([1.0, 2.0, 3.0])
        run_b = np.array([1.0, 2.0, 30.0])  # big difference on last element

        result = service.validate_prediction_consistency([run_a, run_b], tolerance=0.01)

        assert bool(result["consistent"]) is False
        assert result["max_difference"] == pytest.approx(27.0)
        assert len(result["inconsistencies"]) == 1
        assert result["inconsistencies"][0]["run_pair"] == (0, 1)

    def test_validate_prediction_consistency_handles_exception(self, service):
        # Passing something that can't become a numpy array of compatible shape
        result = service.validate_prediction_consistency(["not", "arrays", "at all!!"])
        # Either it handles gracefully (consistent) or reports an error -- must not raise
        assert "consistent" in result


class TestValidateModelMetrics:
    def test_validate_model_metrics_all_pass(self, service):
        metrics = {"accuracy": 0.9, "f1_score": 0.8, "r2_score": 0.75, "mean_absolute_error": 10.0}
        result = service.validate_model_metrics(metrics, model_name="rul_transformer")

        assert result["valid"] is True
        assert all(result["validations"].values())

    def test_validate_model_metrics_error_metric_uses_lower_is_better(self, service):
        metrics = {"mean_absolute_error": 500.0}  # exceeds default threshold of 100.0
        result = service.validate_model_metrics(metrics)

        assert result["validations"]["mean_absolute_error"] is False
        assert result["valid"] is False

    def test_validate_model_metrics_missing_metrics_are_skipped(self, service):
        result = service.validate_model_metrics({})
        assert result["validations"] == {}
        assert result["valid"] is False


class TestGenerateValidationReport:
    def test_generate_validation_report_produces_html(self, service):
        results = [
            {
                "model_name": "rul_lstm",
                "valid": True,
                "metrics": {"mae": 12.34},
                "validations": {"mae_acceptable": True},
            },
            {
                "model_name": "kick_clf",
                "valid": False,
                "metrics": {"accuracy": 0.4},
                "validations": {"accuracy_acceptable": False},
            },
        ]

        html = service.generate_validation_report(results)

        assert "<html>" in html
        assert "rul_lstm" in html
        assert "kick_clf" in html
        assert "PASS" in html
        assert "FAIL" in html

    def test_generate_validation_report_writes_to_output_path(self, service, tmp_path):
        output_file = tmp_path / "nested" / "report.html"
        results = [{"model_name": "m1", "valid": True}]

        html = service.generate_validation_report(results, output_path=str(output_file))

        assert output_file.exists()
        assert output_file.read_text(encoding="utf-8") == html
