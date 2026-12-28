from datetime import timedelta

from django.contrib.auth.models import Group, User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.candidates.models import Candidate
from apps.elections.models import Election
from apps.voters.models import Voter


class ManagementApiTests(APITestCase):
    def setUp(self):
        manager_role = Group.objects.get(name="ElectionManager")
        self.manager = User.objects.create_user(
            username="manager",
            password="secure-test-password",
        )
        self.manager.groups.add(manager_role)
        auditor_role = Group.objects.get(name="Auditor")
        self.auditor = User.objects.create_user(
            username="auditor",
            password="secure-test-password",
        )
        self.auditor.groups.add(auditor_role)

    def authenticate_as(self, user):
        self.client.force_authenticate(user=user)

    def test_login_profile_and_logout_use_revocable_token(self):
        response = self.client.post(
            "/api/v1/auth/login/",
            {"username": "manager", "password": "secure-test-password"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        token = response.data["token"]
        self.assertIn("ElectionManager", response.data["user"]["roles"])
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        self.assertEqual(self.client.get("/api/v1/auth/me/").status_code, 200)
        self.assertEqual(self.client.post("/api/v1/auth/logout/").status_code, 204)
        self.assertEqual(self.client.get("/api/v1/auth/me/").status_code, 401)

    def test_auditor_can_read_but_cannot_change_voters(self):
        self.authenticate_as(self.auditor)

        list_response = self.client.get("/api/v1/voters/")
        create_response = self.client.post(
            "/api/v1/voters/",
            {"registration_number": "V-1", "full_name": "Pessoa Teste"},
            format="json",
        )

        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(create_response.status_code, 403)
        self.assertEqual(Voter.objects.count(), 0)

    def test_voter_delete_is_a_soft_deactivation(self):
        self.authenticate_as(self.manager)
        voter = Voter.objects.create(
            registration_number="V-2",
            full_name="Pessoa Teste",
        )

        response = self.client.delete(f"/api/v1/voters/{voter.id}/")

        self.assertEqual(response.status_code, 204)
        voter.refresh_from_db()
        self.assertFalse(voter.is_active)

    def test_csv_import_is_all_or_nothing_and_normalizes_identifiers(self):
        self.authenticate_as(self.manager)
        csv_content = (
            "registration_number,full_name,province\n"
            "v-3,Pessoa Um,Luanda\n"
            "V-3,Pessoa Duplicada,Benguela\n"
        )
        upload = SimpleUploadedFile("voters.csv", csv_content.encode(), content_type="text/csv")

        response = self.client.post(
            "/api/v1/voters/import-csv/",
            {"file": upload},
            format="multipart",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Voter.objects.count(), 0)

        valid_upload = SimpleUploadedFile(
            "voters.csv",
            b"registration_number,full_name,province\nv-3,Pessoa Um,Luanda\n",
            content_type="text/csv",
        )
        response = self.client.post(
            "/api/v1/voters/import-csv/",
            {"file": valid_upload},
            format="multipart",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Voter.objects.get().registration_number, "V-3")

    def test_election_options_and_state_transitions(self):
        self.authenticate_as(self.manager)
        starts_at = timezone.now() - timedelta(minutes=5)
        ends_at = timezone.now() + timedelta(hours=1)
        create_response = self.client.post(
            "/api/v1/elections/",
            {
                "title": "Eleição de Teste",
                "starts_at": starts_at.isoformat(),
                "ends_at": ends_at.isoformat(),
                "rules": {"minimum_age": 18},
            },
            format="json",
        )
        self.assertEqual(create_response.status_code, 201, create_response.data)
        election_id = create_response.data["id"]

        publish_without_candidate = self.client.patch(
            f"/api/v1/elections/{election_id}/",
            {"status": Election.Status.PUBLISHED},
            format="json",
        )
        self.assertEqual(publish_without_candidate.status_code, 400)

        candidate_response = self.client.post(
            "/api/v1/candidates/",
            {
                "election": election_id,
                "name": "Opção A",
                "display_order": 1,
            },
            format="json",
        )
        self.assertEqual(candidate_response.status_code, 201, candidate_response.data)
        self.assertEqual(Candidate.objects.count(), 1)

        publish_response = self.client.patch(
            f"/api/v1/elections/{election_id}/",
            {"status": Election.Status.PUBLISHED},
            format="json",
        )
        self.assertEqual(publish_response.status_code, 200)

        update_published = self.client.patch(
            f"/api/v1/elections/{election_id}/",
            {"title": "Alteração não permitida"},
            format="json",
        )
        self.assertEqual(update_published.status_code, 400)
