import { describe } from "node:test";
import type { QuickAddApi, QuickAddParams } from "./quickadd";
import type { App } from "obsidian";

/** Centralized setting keys (typed string literals). */
export const SETTINGS = {
	EXPERIMENT_TEMPLATE: "Experiment Template",
	EXPERIMENT_TITLE_TEMPALTE: "Experiment Title Template",
	BOOK_NUMBER: "Book Number",
	AUTHOR_INITIALS: "Author Initials",
} as const;

/** Union of all valid setting key names. */
export type SettingKey = (typeof SETTINGS)[keyof typeof SETTINGS];

/** Shape of the settings passed in from QuickAdd. */
export type Settings = {
	[K in SettingKey]: string | boolean;
};

async function validateAndCollectInputs(
	{ app, quickAddApi, abort, obsidian }: QuickAddParams,
	settings: Settings,
) {
	const { TFile } = obsidian;

	/** Validate template file path. */
	const templatePath = settings[SETTINGS.EXPERIMENT_TEMPLATE] as string;
	const templateFile = app.vault.getAbstractFileByPath(templatePath);
	if (!templateFile || !(templateFile instanceof TFile)) {
		abort(`Template not found: ${templatePath}`);
	}

	/** Validate title template string. */
	const titleTemplate = settings[SETTINGS.EXPERIMENT_TITLE_TEMPALTE] as string;
	if (!titleTemplate) {
		abort("A title template is required!");
	}

	/** Optional: author initials. */
	const authorInitials =
		(settings[SETTINGS.AUTHOR_INITIALS] as string) ||
		(await quickAddApi.inputPrompt("Author initials?"));

	/** Required: book number. */
	const bookNumber =
		(settings[SETTINGS.BOOK_NUMBER] as string) ||
		(await quickAddApi.inputPrompt("Book number?"));
	if (!bookNumber) {
		abort("Book number is required!");
	}

	/** Required: experiment number. */
	const exptNumber =
		(await quickAddApi.inputPrompt("Experiment number?", "123")) || "";
	if (!exptNumber) {
		abort("Experiment number is required!");
	}

	return {
		templateFile,
		titleTemplate,
		authorInitials,
		bookNumber,
		exptNumber,
	};
}

/** Main QuickAdd script entry point. */
async function main(params: QuickAddParams, settings: Settings): Promise<void> {
	const { app, quickAddApi, abort, obsidian } = params;
	const { Notice } = obsidian;

	const {
		templateFile,
		titleTemplate,
		authorInitials,
		bookNumber,
		exptNumber,
	} = await validateAndCollectInputs(params, settings);

	const title = await quickAddApi.format(titleTemplate, {
		initials: authorInitials,
		book: bookNumber,
		number: exptNumber,
	});

	new Notice(`${title}`);
}

/** QuickAdd script descriptor (entry + configurable options). */
module.exports = {
	entry: main,
	settings: {
		name: "New Experiment",
		author: "Thor",
		options: {
			[SETTINGS.EXPERIMENT_TEMPLATE]: {
				type: "text",
				defaultValue: "",
				placeholder: "Experiment template file.",
				description: "Path of the new experiment template.",
			},
			[SETTINGS.EXPERIMENT_TITLE_TEMPALTE]: {
				type: "text",
				defaultValue: "{{VALUE:initials}}-{{VALUE:book}}-{{VALUE:number}}",
				placeholder: "{{VALUE:initials}}-{{VALUE:book}}-{{VALUE:number}}",
				description:
					"Template string for formatting the experiment title. `initials`, `book`, and `number` are passed in, as well as normal QuickAdd formatting variables.",
			},
			[SETTINGS.AUTHOR_INITIALS]: {
				type: "text",
				defaultValue: "",
				placeholder: "JRR",
				description:
					"Your initials, which will be prepended to the experiment identifier in the default format.",
			},
			[SETTINGS.BOOK_NUMBER]: {
				type: "text",
				defaultValue: "",
				placeholder: "Current book number",
				description:
					"Current book that new experiments should be added to. If none is provided, the user will be prompted.",
			},
		},
	},
};
