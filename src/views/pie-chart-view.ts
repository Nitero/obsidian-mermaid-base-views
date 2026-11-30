import {MermaidBasesView} from "../core/mermaid-bases-view";
import {escapeMermaidQuotedText} from "../utils/mermaid-text";
import {parseFiniteNumber} from "../utils/numeric-values";
import {formatAggregateNumber} from "../utils/aggregate-number-format";
import {MERMAID_CONFIG_EXAMPLES} from "../view-options/mermaid-config-examples";
import {MermaidViewRegistrationData} from "../core/mermaid-view-registration-data";
import {createPropertyTypeFilter} from "../view-options/property-filters";
import {COMMON_VIEW_OPTIONS, FILE_SIZE_PLACEHOLDER} from "../view-options/common-options";

export class PieChartView extends MermaidBasesView {
	readonly type = PieChartView.RegistrationData.id;
	readonly registrationData = PieChartView.RegistrationData;

	static readonly RegistrationData: MermaidViewRegistrationData = {
		id: "mermaid-pie-chart",
		name: "Pie Chart",
		icon: "pie-chart",
		getOptions: () => [
			{
				type: "text",
				displayName: COMMON_VIEW_OPTIONS.title.displayName,
				key: COMMON_VIEW_OPTIONS.title.key,
				default: COMMON_VIEW_OPTIONS.title.default,
			},
			{
				type: "property",
				displayName: "Category property",
				key: "categoryProperty",
				placeholder: "e.g. tag or folder",
			},
			{
				type: "property",
				displayName: "Value property (optional)",
				key: "valueProperty",
				placeholder: FILE_SIZE_PLACEHOLDER,
				filter: createPropertyTypeFilter("number"),
			},
			{
				type: "toggle",
				displayName: COMMON_VIEW_OPTIONS.showDataLabel.displayName,
				key: COMMON_VIEW_OPTIONS.showDataLabel.key,
				default: COMMON_VIEW_OPTIONS.showDataLabel.default,
			},
			{type: "text", ...COMMON_VIEW_OPTIONS.decimalPlaces},
			{
				type: "text",
				displayName: COMMON_VIEW_OPTIONS.mermaidConfigOverride.displayName,
				key: COMMON_VIEW_OPTIONS.mermaidConfigOverride.key,
				placeholder: MERMAID_CONFIG_EXAMPLES.pie.directive,
			},
		],
	};

	protected async render(): Promise<void> {
		const categoryPropertyId = this.config.getAsPropertyId("categoryProperty");
		const valuePropertyId = this.config.getAsPropertyId("valueProperty");
		const title = this.getOptionalTitle();
		const showDataLabel = this.getBooleanConfig("showDataLabel");

		if (!categoryPropertyId) {
			this.containerEl.createDiv({text: "Configure a category property in the view settings."});
			return;
		}

		const decimalPlaces = this.getNumberConfig(COMMON_VIEW_OPTIONS.decimalPlaces.key);
		if (decimalPlaces !== null && (!Number.isInteger(decimalPlaces) || decimalPlaces < 0 || decimalPlaces > 100)) {
			this.containerEl.createDiv({text: "Decimal places must be a whole number from 0 to 100, or empty for automatic precision."});
			return;
		}

		const categoryTotals = new Map<string, number>();

		for (const group of this.data.groupedData) {
			for (const entry of group.entries) {
				const categoryValue = entry.getValue(categoryPropertyId);
				if (categoryValue == null)
					continue;

				const label = categoryValue.toString();
				if (!label)
					continue;

				const amount = valuePropertyId
					? parseFiniteNumber(entry.getValue(valuePropertyId)) ?? 1
					: 1;

				categoryTotals.set(label, (categoryTotals.get(label) ?? 0) + amount);
			}
		}

		if (categoryTotals.size === 0) {
			this.containerEl.createDiv({text: "No data to display for the current filter and configuration."});
			return;
		}

		const lines = [`pie${showDataLabel ? " showData" : ""}${title !== null ? ` title ${title}` : ""}`];
		for (const [label, amount] of categoryTotals)
			lines.push(`    "${escapeMermaidQuotedText(label)}" : ${formatAggregateNumber(amount, decimalPlaces)}`);

		const mermaidCode = lines.join("\n");

		await this.renderMermaid(mermaidCode, this.plugin.settings.pieChartMermaidConfig);
	}
}
