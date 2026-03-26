import frappe


@frappe.whitelist()
def get_bulk_role_matrix(roles, doctype):
    roles = frappe.parse_json(roles)
    result = []

    for role in roles:

        # 1️⃣ Get Standard DocPerm
        standard = frappe.get_all(
            "DocPerm",
            filters={"parent": doctype, "role": role},
            fields=[
                "read",
                "write",
                "create",
                "delete",
                "submit",
                "cancel",
                "amend",
                "print",
                "email",
                "report",
                "import",
                "export",
                "share",
            ],
            limit=1,
        )

        # 2️⃣ Get Custom Override (if exists)
        custom = frappe.get_all(
            "Custom DocPerm",
            filters={"parent": doctype, "role": role},
            fields=[
                "read",
                "write",
                "create",
                "delete",
                "submit",
                "cancel",
                "amend",
                "print",
                "email",
                "report",
                "import",
                "export",
                "share",
            ],
            limit=1,
        )

        permissions = {}

        if standard:
            permissions.update(standard[0])

        if custom:
            permissions.update(custom[0])  # override standard

        result.append({"role": role, "permissions": permissions})

    return result


@frappe.whitelist()
def save_bulk_role_matrix(doctype, updates):
    updates = frappe.parse_json(updates)

    for row in updates:
        role = row["role"]
        perms = row["perms"]

        doc = get_or_create_docperm(role, doctype)

        for key, val in perms.items():
            doc.set(key, val)

        doc.save(ignore_permissions=True)

    frappe.db.commit()
    return True


def get_or_create_docperm(role, doctype):
    existing = frappe.get_all(
        "Custom DocPerm", filters={"parent": doctype, "role": role}, limit=1
    )

    if existing:
        return frappe.get_doc("Custom DocPerm", existing[0].name)

    doc = frappe.get_doc(
        {
            "doctype": "Custom DocPerm",
            "parent": doctype,
            "parenttype": "DocType",
            "role": role,
        }
    )
    doc.insert(ignore_permissions=True)
    return doc
