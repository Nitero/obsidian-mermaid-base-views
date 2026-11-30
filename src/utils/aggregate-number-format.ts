export function formatAggregateNumber(value: number, decimalPlaces: number | null): string {
	const normalized = decimalPlaces === null && !Number.isInteger(value)
		? Number(value.toPrecision(12)) : value;

	const formatOptions: Intl.NumberFormatOptions = {useGrouping: false};
	if (decimalPlaces === null)
		formatOptions.maximumSignificantDigits = 21;
	else
		formatOptions.maximumFractionDigits = decimalPlaces;

	const formatted = normalized.toLocaleString("en-US", formatOptions);
	return formatted === "-0" ? "0" : formatted;
}
