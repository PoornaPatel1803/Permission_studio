import { MATRIX_RIGHTS, RIGHT_LABELS, RIGHT_FULL_LABELS, PERM_ICONS, esc } from "../utils/helpers";

export class MatrixView {
	constructor(opts) {
		this.wrapper = opts.wrapper;
		this.data = opts.data;
		this.mode = opts.mode; // "user" | "doctype"
		this.on_why_click = opts.on_why_click;
		this.on_restrictions_click = opts.on_restrictions_click;

		// ADDED (missing part)
		this.selected_roles = new Set();
		this.expanded_rows = new Set();

		this.render();
	}

	render() {
		this.wrapper.empty();
		if (this.mode === "user") {
			this._render_user_header();
			this._render_user_matrix();
		} else {
			this._render_doctype_header();
			this._render_doctype_matrix();
		}
	}

	_refresh_matrix() {
		this.wrapper.find(".ps-table-hint").remove();
		this.wrapper.find(".ps-matrix-scroll").remove();
		this._render_user_matrix();

		const count =
			this.selected_roles.size === 0
				? this.data.matrix.length
				: this.data.matrix.filter((row) =>
						row.roles?.some((role) => this.selected_roles.has(role)),
					).length;

		this.wrapper.find(".ps-stats").text(`Showing ${count} DocTypes`);
	}

	_render_user_header() {
		const d = this.data;
		const roles_html = d.roles
			.map((r) => `<button class="ps-badge" data-role="${esc(r)}">${esc(r)}</button>`)
			.join(" ");

		const $header = $(`
			<div class="ps-matrix-header">
				<div class="ps-user-info">
					<div class="ps-user-details">
						<h3>${esc(d.user)}</h3>
						<div class="ps-roles-list">
							<span class="ps-badge ps-badge-all active" data-role="">All</span>
							${roles_html}
						</div>
						${d.role_profile ? `<div class="ps-role-profile">${__("Role Profile")}: <strong>${esc(d.role_profile)}</strong></div>` : ""}
						<div class="ps-stats">${__("Showing {0} DocTypes", [d.total_doctypes])}</div>
					</div>
				</div>
				<div class="ps-header-actions">
					<button class="btn btn-xs btn-default ps-restrictions-btn">
						${frappe.utils.icon("lock", "xs")} ${__("View Restrictions")}
					</button>
				</div>
			</div>
		`);

		// FIXED CLICK HANDLER
		$header.find(".ps-roles-list .ps-badge").on("click", (e) => {
			const $btn = $(e.currentTarget);
			const role = $btn.data("role") || "";

			if (!role) {
				// All clicked
				this.selected_roles.clear();
				$header.find(".ps-badge").removeClass("active");
				$btn.addClass("active");
			} else {
				// Remove All
				$header.find(".ps-badge-all").removeClass("active");

				if (this.selected_roles.has(role)) {
					this.selected_roles.delete(role);
					$btn.removeClass("active");
				} else {
					this.selected_roles.add(role);
					$btn.addClass("active");
				}
				if (this.selected_roles.size === 0) {
					$header.find(".ps-badge").removeClass("active");
					$header.find(".ps-badge-all").addClass("active");
				}
			}

			// ADD THIS LINE
			this._refresh_matrix();
		});

		$header.find(".ps-restrictions-btn").on("click", () => {
			if (this.on_restrictions_click) this.on_restrictions_click();
		});

		this.wrapper.append($header);
	}

	_render_role_permissions(row) {
		return row.role_permissions
			.map((r) => {
				let html = `<tr class="ps-expand-inner-row">`;

				// Empty Doctype column
				html += `<td></td>`;

				// Role column
				html += `
      <td class="ps-col-role">
        <div class="ps-role-level">
          <span class="ps-mini-badge">${esc(r.role)}</span>
          <span class="ps-mini-badge ps-level-badge">L${r.permlevel}</span>
        </div>
      </td>
    `;

				// Permissions columns (MATCH EXACT MATRIX)
				MATRIX_RIGHTS.forEach((p) => {
					const val = r.permissions[p];

					if (val === "na") {
						html += `<td class="ps-cell ps-cell-na">—</td>`;
					} else {
						html += `
          <td class="ps-cell">
            <input type="checkbox"
                ${val ? "checked" : ""}
                data-role="${esc(r.role)}"
                data-perm="${p}"
                data-doctype="${esc(row.doctype)}"
                data-level="${r.permlevel}"
                />
          </td>
        `;
					}
				});

				// Actions column (empty)
				html += `<td></td>`;

				html += `</tr>`;

				return html;
			})
			.join("");
	}

	_render_user_matrix() {
		const d = this.data;

		if (!d.matrix || !d.matrix.length) {
			this.wrapper.append(
				$(
					`<div class="ps-empty-state">${__("No permissions found for this user. They may have no roles assigned or no DocTypes match the current filter.")}</div>`,
				),
			);
			return;
		}

		let html = `<div class="ps-matrix-scroll"><table class="ps-matrix-table">`;

		// Header (no Why? column)
		html += `<thead><tr>
			<th class="ps-col-doctype">${__("DOCTYPE")}</th>
			<th class="ps-col-role">${__("ROLES")}</th>`;
		MATRIX_RIGHTS.forEach((r) => {
			html += `<th class="ps-col-perm" title="${RIGHT_FULL_LABELS[r] || r}">${RIGHT_LABELS[r]}</th>`;
		});
		// ADD THIS COLUMN
		html += `<th class="ps-col-actions"></th>`;
		html += `</tr></thead>`;

		// Body
		html += `<tbody>`;

		const filteredMatrix =
			this.selected_roles.size === 0
				? d.matrix
				: d.matrix.filter((row) =>
						row.roles?.some((role) => this.selected_roles.has(role)),
					);

		filteredMatrix.forEach((row) => {
			html += `<tr class="ps-matrix-row" data-doctype="${esc(row.doctype)}">`;
			html += `<td class="ps-col-doctype">
				<a href="/app/${frappe.router.slug(row.doctype)}" target="_blank">${esc(row.doctype)}</a>
			</td>`;

			html += `<td class="ps-col-role">
            ${(row.role_levels || [])
				.map(
					(r) => `
                <div class="ps-role-level">
                    <span class="ps-mini-badge">${esc(r.role)}</span>
                    <span class="ps-mini-badge ps-level-badge">L${r.permlevel}</span>
                </div>
            `,
				)
				.join("")}
        </td>`;

			MATRIX_RIGHTS.forEach((r) => {
				const val = row.permissions[r];
				const status_label =
					val === "allow"
						? "Allowed"
						: val === "deny"
							? "Denied"
							: val === "cond"
								? "Conditional"
								: "N/A";
				const clickable = this.on_why_click ? "ps-cell-clickable" : "";
				html += `<td class="ps-cell ps-cell-${val} ${clickable}"
					title="${RIGHT_FULL_LABELS[r] || r}: ${status_label} — Click to explain"
					data-doctype="${esc(row.doctype)}" data-ptype="${r}">${PERM_ICONS[val]}</td>`;
			});
			// Actions column
			html += `<td class="ps-col-actions">
                <button class="ps-action-btn" data-doctype="${esc(row.doctype)}">
	<span class="ps-ellipsis">${PERM_ICONS["option"]}</span>
</button>
            </td>`;

			html += `</tr>`;

			// Expandable row (hidden by default)
			html += `
            <tbody class="ps-expand-row" data-parent="${esc(row.doctype)}" style="display:none;">
            ${this._render_role_permissions(row)}
            </tbody>
            `;
		});

		html += `</tbody></table></div>`;

		const $table = $(html);

		// Restore expanded rows
		this.expanded_rows.forEach((dt) => {
			$table.find(`.ps-expand-row[data-parent="${dt}"]`).show();
		});

		$table.find(".ps-action-btn").on("click", (e) => {
			e.stopPropagation();

			const dt = $(e.currentTarget).data("doctype");
			const $expandRow = $(`.ps-expand-row[data-parent="${dt}"]`);

			// Toggle UI
			$expandRow.toggle();

			// Track state
			if (this.expanded_rows.has(dt)) {
				this.expanded_rows.delete(dt);
			} else {
				this.expanded_rows.add(dt);
			}

			$(e.currentTarget).toggleClass("active");
		});

		// Click on any permission cell to explain
		$table.find(".ps-cell-clickable").on("click", (e) => {
			const $cell = $(e.currentTarget);
			const doctype = $cell.data("doctype");
			const ptype = $cell.data("ptype");
			if (this.on_why_click) this.on_why_click(doctype, ptype);
		});

		// Handle permission update
		$table.find("input[type='checkbox']").on("change", async (e) => {
			const el = e.currentTarget;

			const doctype = el.dataset.doctype;
			const role = el.dataset.role;
			const perm = el.dataset.perm;
			const permlevel = parseInt(el.dataset.level);
			const value = el.checked ? 1 : 0;

			// update local data
			const row = this.data.matrix.find((r) => r.doctype === doctype);

			if (row) {
				const roleObj = row.role_permissions.find(
					(r) => r.role === role && r.permlevel === permlevel,
				);

				if (roleObj) {
					roleObj.permissions[perm] = value;
				}

				// recompute top matrix
				this._recompute_effective_permissions(row);

				this._refresh_matrix();
			}

			el.disabled = true;

			try {
				await frappe.call({
					method: "permission_studio.api.matrix.update_role_permission", // change this
					args: {
						doctype,
						role,
						permlevel,
						perm_type: perm,
						value,
					},
				});

				frappe.show_alert({ message: "Updated", indicator: "green" });
			} catch (err) {
				frappe.show_alert({ message: "Failed", indicator: "red" });

				// revert UI
				el.checked = !value;
			} finally {
				el.disabled = false;
			}
		});

		this.wrapper.append($table);
	}

	_recompute_effective_permissions(row) {
		const result = {};

		MATRIX_RIGHTS.forEach((perm) => {
			let hasAllow = false;

			for (const role of row.role_permissions) {
				const val = role.permissions[perm];

				if (val === "na") continue;

				if (val === 1) {
					hasAllow = true;
					break;
				}
			}

			result[perm] = hasAllow ? "allow" : "deny";
		});

		row.permissions = result;
	}

	_render_doctype_header() {
		const d = this.data;
		this.wrapper.append(
			$(`
			<div class="ps-matrix-header">
				<div class="ps-doctype-info">
					<h3>${esc(d.doctype)}</h3>
					<div class="ps-stats">
						${__("Module")}: ${esc(d.module)} |
						${d.is_submittable ? __("Submittable") : __("Not Submittable")} |
						${
							d.is_custom
								? `<span class="ps-badge ps-badge-custom">${__("Custom Perms Active")}</span>`
								: `<span class="ps-badge">${__("Standard Perms")}</span>`
						}
					</div>
				</div>
			</div>
		`),
		);
	}

	_render_doctype_matrix() {
		const d = this.data;

		if (!d.roles || !d.roles.length) {
			this.wrapper.append(
				$(
					`<div class="ps-empty-state">${__("No role permissions defined for this DocType.")}</div>`,
				),
			);
			return;
		}

		let html = `<div class="ps-matrix-scroll"><table class="ps-matrix-table">`;

		html += `<thead><tr>
			<th class="ps-col-role">${__("Role")}</th>
			<th class="ps-col-level">${__("Level")}</th>
			<th class="ps-col-owner">${__("If Owner")}</th>`;
		MATRIX_RIGHTS.forEach((r) => {
			html += `<th class="ps-col-perm" title="${r}">${RIGHT_LABELS[r]}</th>`;
		});
		html += `</tr></thead><tbody>`;

		d.roles.forEach((row) => {
			html += `<tr class="ps-matrix-row">`;
			html += `<td class="ps-col-role">${esc(row.role)}</td>`;
			html += `<td class="ps-col-level">${row.permlevel}</td>`;
			html += `<td class="ps-col-owner">${row.if_owner ? "\u2713" : ""}</td>`;

			MATRIX_RIGHTS.forEach((r) => {
				const val = row.permissions[r];
				if (val === "na") {
					html += `<td class="ps-cell ps-cell-na">\u2014</td>`;
				} else {
					const cls = val ? "ps-cell-allow" : "ps-cell-deny";
					html += `<td class="ps-cell ${cls}">${val ? "\u2713" : "\u2717"}</td>`;
				}
			});

			html += `</tr>`;
		});

		html += `</tbody></table></div>`;
		this.wrapper.append($(html));
	}
}
