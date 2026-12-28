from django.urls import path

from apps.biometrics.views import enroll_voter

urlpatterns = [
    path("voters/enroll/", enroll_voter, name="voter-enrollment"),
]
