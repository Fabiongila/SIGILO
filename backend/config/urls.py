"""Root URL configuration."""
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.biometrics.api import BiometricSessionViewSet, VoterBiometricSessionViewSet
from apps.candidates.views import CandidateViewSet
from apps.devices.views import DeviceViewSet
from apps.elections.views import ElectionViewSet
from apps.voters.views import VoterViewSet
from config.health import health

router = DefaultRouter()
router.register("voters", VoterViewSet, basename="voter")
router.register("elections", ElectionViewSet, basename="election")
router.register("candidates", CandidateViewSet, basename="candidate")
router.register("biometric-sessions", BiometricSessionViewSet, basename="biometric-session")
router.register("devices", DeviceViewSet, basename="device")

urlpatterns = [
    path("api/health/", health, name="api-health"),
    path("admin/", admin.site.urls),
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/", include("apps.biometrics.urls")),
    path(
        "api/v1/voters/<uuid:voter_pk>/biometric-sessions/",
        VoterBiometricSessionViewSet.as_view({"post": "create"}),
        name="voter-biometric-sessions",
    ),
    path("api/v1/", include(router.urls)),
]
