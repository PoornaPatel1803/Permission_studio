const PERMISSIONS = [
	{ key: "read", label: "Read", short: "R" },
	{ key: "write", label: "Write", short: "W" },
	{ key: "create", label: "Create", short: "C" },
	{ key: "delete", label: "Delete", short: "D" },
	{ key: "submit", label: "Submit", short: "S" },
	{ key: "cancel", label: "Cancel", short: "X" },
	{ key: "amend", label: "Amend", short: "A" },
	{ key: "print", label: "Print", short: "PR" },
	{ key: "email", label: "Email", short: "EM" },
	{ key: "report", label: "Report", short: "RP" },
	{ key: "import", label: "Import", short: "IM" },
	{ key: "export", label: "Export", short: "EX" },
	{ key: "share", label: "Share", short: "SH" },
];

export class BulkRoleMatrix {
	constructor({ wrapper, data, doctype }) {
		this.wrapper = wrapper;
		this.data = data;
		this.doctype = doctype;
		this.render();
	}

	render() {
		this.wrapper.empty();

		let html = `<table class="table table-bordered table-sm">
			<thead>
				<tr>
					<th>Role</th>`;

		// Dynamic Header with Tooltip
		PERMISSIONS.forEach((p) => {
			html += `
				<th title="${p.label}" style="cursor:help">
					${p.short}
				</th>
			`;
		});

		html += `</tr></thead><tbody>`;

		// Render Rows (Loop Roles)
		this.data.forEach((row) => {
			html += `
				<tr data-role="${row.role}">
					<td><strong>${row.role}</strong></td>
			`;

			PERMISSIONS.forEach((p) => {
				const checked = row.permissions?.[p.key] ? "checked" : "";
				html += `
					<td>
						<input type="checkbox" 
							   data-field="${p.key}" 
							   ${checked}>
					</td>
				`;
			});

			html += `</tr>`;
		});

		html += `
			</tbody>
		</table>

		<div class="mt-3">
			<button class="btn btn-primary ps-save-bulk">
				Save Changes
			</button>
		</div>
		`;

		this.wrapper.html(html);

		this.wrapper.find(".ps-save-bulk").on("click", () => {
			this.save();
		});
	}

	save() {
		let updates = [];

		this.wrapper.find("tbody tr").each(function () {
			const role = $(this).data("role");
			let perms = {};

			$(this)
				.find("input")
				.each(function () {
					perms[$(this).data("field")] = $(this).is(":checked") ? 1 : 0;
				});

			updates.push({ role, perms });
		});

		frappe.call({
			method: "permission_studio.api.bulk.save_bulk_role_matrix",
			args: {
				doctype: this.doctype,
				updates,
			},
			freeze: true,
			freeze_message: __("Saving permissions..."),
			callback: () => {
				frappe.msgprint({
					title: __("Success"),
					message: __("Permissions updated successfully"),
					indicator: "green",
				});
			},
		});
	}
}
