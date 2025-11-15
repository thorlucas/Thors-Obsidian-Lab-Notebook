import type { QuickAddParams } from "./quickadd";

export const SETTINGS = {
	BOOK_NUMBER: "Book Number",
} as const;

export type SettingKey = (typeof SETTINGS)[keyof typeof SETTINGS];

export type Settings = {
	[K in SettingKey]: string | boolean;
};

/**
 * Entry point for QuickAdd user scripts.
 * QuickAdd will call this default export with the params object.
 */
async function main(
	{ app, quickAddApi, obsidian }: QuickAddParams,
	settings: Settings,
): Promise<void> {
	const { Notice } = obsidian;
	new Notice(`Current book: ${settings[SETTINGS.BOOK_NUMBER]}`);
}

module.exports = {
	entry: main,
	settings: {
		name: "New Experiment",
		author: "Thor",
		options: {
			[SETTINGS.BOOK_NUMBER]: {
				type: "text",
				defaultValue: "",
				placeholder: "Current book number",
				description: "Current book that new experiments should be added to.",
			},
		},
	},
};
