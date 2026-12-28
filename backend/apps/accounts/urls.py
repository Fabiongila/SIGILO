from django.urls import path

from apps.accounts.views import CurrentAccountView, LoginView, LogoutView

urlpatterns = [
    path("login/", LoginView.as_view(), name="api-login"),
    path("me/", CurrentAccountView.as_view(), name="api-current-account"),
    path("logout/", LogoutView.as_view(), name="api-logout"),
]
