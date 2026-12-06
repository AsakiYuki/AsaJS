import { AnimationKeyframe } from "../components/AnimationKeyframe.js"
import { AnimType } from "../types/enums/AnimType.js"
import { BagBinding } from "../types/enums/BagBinding.js"
import { KeyframeAnimationProperties } from "../types/properties/element/Animation.js"
import { Binding } from "../types/properties/value.js"
import { config } from "./Configuration.js"

export function FormatProperties(properties: Record<string, any> = {}) {
	const formatted: Record<string, any> = { ...properties }
	const propertyBag: Record<Binding, any> = {}

	for (const [key, value] of Object.entries(formatted)) {
		if (key.startsWith("#")) {
			propertyBag[key as Binding] = value
			delete formatted[key]
		} else if (key.startsWith("$")) {
			const [varName, varType] = key.split("|")
			if (!varType || varType === "default") continue
			if (varType === "d") {
				formatted[`${varName}|default`] = value
				delete formatted[key]
			} else {
				throw new Error(`Invalid variable type: ${varType}`)
			}
		}
	}

	if (config.compiler?.fixInventoryItemRenderer && propertyBag[BagBinding.ITEM_ID_AUX]) {
		propertyBag[BagBinding.ITEM_ID_AUX] = `(${propertyBag[BagBinding.ITEM_ID_AUX]} / 1)`
	}

	if (formatted.anchor) {
		formatted.anchor_from = formatted.anchor_to = formatted.anchor
		delete formatted.anchor
	}

	if (formatted.fit_to_width) {
		formatted["$fit_to_width"] = formatted.fit_to_width
		delete formatted.fit_to_width
	}

	if (Object.keys(propertyBag).length) {
		formatted.property_bag = formatted.property_bag ? { ...propertyBag, ...formatted.property_bag } : propertyBag
	}

	return formatted
}

export function FormatAnimationProperties<T extends AnimType>(properties: KeyframeAnimationProperties<T>) {
	if (properties.next instanceof AnimationKeyframe) {
		return { ...properties, next: `${properties.next}` }
	}
	return properties
}
