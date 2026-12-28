from django.db import migrations


MODEL_ROLES = {
    "voters": ("voter",),
    "elections": ("election",),
    "candidates": ("candidate",),
}
WRITE_PERMISSIONS = ("add", "change", "delete", "view")
READ_PERMISSIONS = ("view",)


def assign_role_permissions(apps, schema_editor):
    Group = apps.get_model("auth", "Group")
    Permission = apps.get_model("auth", "Permission")
    ContentType = apps.get_model("contenttypes", "ContentType")
    db_alias = schema_editor.connection.alias

    for role_name, permission_actions in (
        ("Administrator", WRITE_PERMISSIONS),
        ("ElectionManager", WRITE_PERMISSIONS),
        ("Auditor", READ_PERMISSIONS),
    ):
        group, _ = Group.objects.using(db_alias).get_or_create(name=role_name)
        for app_label, model_names in MODEL_ROLES.items():
            for model_name in model_names:
                content_type, _ = ContentType.objects.using(db_alias).get_or_create(
                    app_label=app_label,
                    model=model_name,
                )
                for action in permission_actions:
                    codename = f"{action}_{model_name}"
                    permission, _ = Permission.objects.using(db_alias).get_or_create(
                        content_type=content_type,
                        codename=codename,
                        defaults={"name": f"Can {action} {model_name}"},
                    )
                    group.permissions.add(permission)


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0001_seed_roles"),
        ("candidates", "0001_initial"),
        ("elections", "0001_initial"),
        ("voters", "0003_alter_voter_registration_number_and_more"),
    ]

    operations = [
        migrations.RunPython(assign_role_permissions, migrations.RunPython.noop),
    ]
