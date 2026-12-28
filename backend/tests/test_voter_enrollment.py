import json
from datetime import date

from django.test import TestCase

from apps.biometrics.models import BiometricEnrollment
from apps.voters.models import Voter


class VoterEnrollmentApiTests(TestCase):
    endpoint = "/api/v1/voters/enroll/"
    headers = {"HTTP_X_DEVICE_TOKEN": "test-device-token"}

    def payload(self):
        return {
            "person": {
                "registration_number": "VOTER-001",
                "full_name": "Nome de Teste",
                "date_of_birth": "1990-04-12",
                "province": "Luanda",
                "municipality": "Talatona",
            },
            "sensor": {
                "device_id": "ESP32-001",
                "fingerprint_id": 17,
                "captured_at": "2026-12-23T12:00:00Z",
            },
        }

    def test_saves_person_and_sensor_reference_together(self):
        response = self.client.post(
            self.endpoint,
            data=json.dumps(self.payload()),
            content_type="application/json",
            **self.headers,
        )

        self.assertEqual(response.status_code, 201)
        voter = Voter.objects.get(registration_number="VOTER-001")
        enrollment = BiometricEnrollment.objects.get(voter=voter)
        self.assertEqual(voter.date_of_birth, date(1990, 4, 12))
        self.assertEqual(enrollment.device_id, "ESP32-001")
        self.assertEqual(enrollment.fingerprint_id, 17)
        self.assertNotIn("full_name", response.json())

    def test_rejects_sensor_template_data(self):
        payload = self.payload()
        payload["sensor"]["template"] = "biometric-data"

        response = self.client.post(
            self.endpoint,
            data=json.dumps(payload),
            content_type="application/json",
            **self.headers,
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Voter.objects.count(), 0)

    def test_rejects_request_without_device_authentication(self):
        response = self.client.post(
            self.endpoint,
            data=json.dumps(self.payload()),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(Voter.objects.count(), 0)

    def test_sensor_slot_cannot_be_assigned_to_two_voters(self):
        first_response = self.client.post(
            self.endpoint,
            data=json.dumps(self.payload()),
            content_type="application/json",
            **self.headers,
        )
        second_payload = self.payload()
        second_payload["person"]["registration_number"] = "VOTER-002"
        second_response = self.client.post(
            self.endpoint,
            data=json.dumps(second_payload),
            content_type="application/json",
            **self.headers,
        )

        self.assertEqual(first_response.status_code, 201)
        self.assertEqual(second_response.status_code, 409)
        self.assertEqual(Voter.objects.count(), 1)
        self.assertEqual(BiometricEnrollment.objects.count(), 1)
