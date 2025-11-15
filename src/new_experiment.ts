import type { QuickAddApi, QuickAddParams } from "./quickadd";
import type {
	MetadataCache,
	TFile,
	TFolder,
	App,
	TAbstractFile,
} from "obsidian";

/** Centralized setting keys (typed string literals). */
export const SETTINGS = {
	EXPERIMENT_TEMPLATE: "Experiment Template",
	EXPERIMENT_FOLDER: "Experiment Folder",
	PROJECT_FOLDER: "Project Folder",
	EXPERIMENT_ID_TEMPLATE: "Experiment ID Template",
	BOOK_NUMBER: "Book Number",
	AUTHOR_INITIALS: "Author Initials",
} as const;

/** Union of all valid setting key names. */
export type SettingKey = (typeof SETTINGS)[keyof typeof SETTINGS];

/** Shape of the settings passed in from QuickAdd. */
export type Settings = {
	[K in SettingKey]: string | boolean;
};

/** Sanitize a title into a safe Obsidian filename (keeps whitespace). */
export function sanitizeFileName(title: string): string {
	return (
		title
			// strip illegal filename chars
			.replace(/[\/\\:*?"<>|]/g, "")
			// strip control characters
			.replace(/[\u0000-\u001F\u007F]/g, "")
			// trim only ends, preserve internal whitespace
			.trim()
	);
}

async function validateInputs(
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

	const exptFolder = settings[SETTINGS.EXPERIMENT_FOLDER] as string;
	const projectFolder = settings[SETTINGS.PROJECT_FOLDER] as string;

	/** Validate title template string. */
	const exptIdTemplate = settings[SETTINGS.EXPERIMENT_ID_TEMPLATE] as string;
	if (!exptIdTemplate) {
		abort("A title template is required!");
	}

	/** Optional: author initials. */
	const authorInitials =
		(settings[SETTINGS.AUTHOR_INITIALS] as string) ||
		(await quickAddApi.inputPrompt("Author initials?"));

	/** Required: book number. */
	const bookNumber =
		Number(settings[SETTINGS.BOOK_NUMBER] as string) ||
		Number(await quickAddApi.inputPrompt("Book number?"));
	if (!bookNumber) {
		abort("Book number is required!");
	}

	return {
		templateFile: templateFile as TFile,
		exptIdTemplate,
		exptFolder,
		projectFolder,
		authorInitials,
		bookNumber,
	};
}

function getExperimentProperties(
	file: TFile,
	metadataCache: MetadataCache,
): {
	book: number;
	number: number;
} | null {
	const cache = metadataCache.getFileCache(file);
	const frontmatter = cache?.frontmatter;

	if (!frontmatter) return null;

	return {
		book: Number(frontmatter.book),
		number: Number(frontmatter.number),
	};
}

async function getNextExperimentNumber(
	obsidian: typeof import("obsidian"),
	app: App,
	exptFolder: string,
	bookNumber: number,
): Promise<number> {
	const { TFolder, TFile } = obsidian;
	const folder = app.vault.getAbstractFileByPath(exptFolder);
	if (!folder || !(folder instanceof TFolder)) {
		throw new Error(`Experiment folder not found: ${exptFolder}!`);
	}

	const metadataCache = app.metadataCache;

	const children = folder.children.filter(
		(f): f is TFile => f instanceof TFile && f.extension === "md",
	);

	let max = 0;

	for (const file of children) {
		const childProps = getExperimentProperties(file, metadataCache);
		if (childProps?.book == bookNumber) {
			if (childProps.number > max) {
				max = childProps.number;
			}
		}
	}

	return max + 1;
}

function getProjects(
	app: App,
	obsidian: typeof import("obsidian"),
	projectFolder: string,
): TFile[] {
	const folder = app.vault.getAbstractFileByPath(projectFolder);
	if (!folder || !(folder instanceof obsidian.TFolder)) {
		throw new Error(`Invalid project folder: ${projectFolder}!`);
	}

	return folder.children.filter(
		(f): f is TFile => f instanceof obsidian.TFile && f.extension === "md",
	);
}

/** Main QuickAdd script entry point. */
async function main(params: QuickAddParams, settings: Settings): Promise<any> {
	const { app, quickAddApi, abort, obsidian } = params;
	const { Notice } = obsidian;

	const {
		templateFile,
		exptIdTemplate,
		exptFolder,
		projectFolder,
		authorInitials,
		bookNumber,
	} = await validateInputs(params, settings);

	const nextExptNumber = await getNextExperimentNumber(
		obsidian,
		app,
		exptFolder,
		bookNumber,
	);

	/** Required: experiment number. */
	const exptNumber = Number(
		await quickAddApi.inputPrompt(
			"Experiment number?",
			String(nextExptNumber),
			String(nextExptNumber),
		),
	);

	/** Coded experiment ID, e.g. TC-1-123 */
	const exptId = await quickAddApi.format(exptIdTemplate, {
		initials: authorInitials,
		book: bookNumber,
		number: exptNumber,
	});

	/** Actual descriptive experiment title */
	const exptDesc = await quickAddApi.inputPrompt(
		"Experiment title / description",
	);

	const exptTitle = exptDesc ? `${exptId} ${exptDesc}` : exptId;

	const projects = getProjects(app, obsidian, projectFolder);
	const projectDisplayItems = projects.map((f) => f.basename);
	const project = await quickAddApi.suggester(
		projectDisplayItems,
		projects,
		"Project?",
	);

	const template = await app.vault.read(templateFile);

	const formattedExpt = await quickAddApi.format(template, {
		title: exptId,
		initials: authorInitials,
		book: bookNumber,
		number: exptNumber,
		project: project.basename,
	});

	const exptFileName = `${sanitizeFileName(exptTitle)}.md`;
	const filePath = `${exptFolder}/${exptFileName}`;

	await app.vault.create(filePath, formattedExpt);

	const newFile = app.vault.getAbstractFileByPath(filePath) as TFile;
	await app.workspace.getLeaf().openFile(newFile);

	return filePath;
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
			[SETTINGS.EXPERIMENT_FOLDER]: {
				type: "text",
				defaultValue: "",
				placeholder: "Experiment folder",
				description: "Path of the folder to save experiments to.",
			},
			[SETTINGS.PROJECT_FOLDER]: {
				type: "text",
				defaultValue: "",
				placeholder: "Project folder",
				description: "Path of the folder project files are saved in.",
			},
			[SETTINGS.EXPERIMENT_ID_TEMPLATE]: {
				type: "text",
				defaultValue: "{{VALUE:initials}}-{{VALUE:book}}-{{VALUE:number}}",
				placeholder: "{{VALUE:initials}}-{{VALUE:book}}-{{VALUE:number}}",
				description:
					"Template string for formatting the experiment title id, e.g. TC-1-123. `initials`, `book`, and `number` are passed in, as well as normal QuickAdd formatting variables.",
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
