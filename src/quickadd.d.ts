import type * as Obsidian from "obsidian";

export interface QuickAddApi {
	/** Prompt for a single text value. */
	inputPrompt(
		header: string,
		placeholder?: string,
		value?: string,
	): Promise<string>;

	/** Wider version of inputPrompt (multi-line UI). */
	wideInputPrompt(
		header: string,
		placeholder?: string,
		value?: string,
	): Promise<string>;

	/** Yes/no confirmation dialog. */
	yesNoPrompt(header: string, text?: string): Promise<boolean>;

	/** Generic info dialog. */
	infoDialog(header: string, text: string | string[]): Promise<void>;

	/**
	 * Suggester UI.
	 * displayItems can be an array OR a function(displayValue) returning a string.
	 */
	suggester<T = any>(
		displayItems: string[] | ((item: T) => string),
		actualItems: T[],
		placeholder?: string,
		allowCustomInput?: boolean,
		options?: {
			renderItem?: (value: T, el: HTMLElement) => void;
		},
	): Promise<T>;

	/** Multiple checkbox selection. */
	checkboxPrompt(items: string[], selectedItems?: string[]): Promise<string[]>;

	/** Multi-input form. Returns a map of id → value. */
	requestInputs(
		inputs: Array<{
			id: string;
			label?: string;
			type:
				| "text"
				| "textarea"
				| "dropdown"
				| "date"
				| "field-suggest"
				| "suggester";
			placeholder?: string;
			defaultValue?: string;
			options?: string[];
			dateFormat?: string;
			description?: string;
			suggesterConfig?: {
				allowCustomInput?: boolean;
				caseSensitive?: boolean;
				multiSelect?: boolean;
			};
		}>,
	): Promise<Record<string, string>>;

	/** Execute another QuickAdd choice. */
	executeChoice(
		choiceName: string,
		variables?: Record<string, any>,
	): Promise<void>;

	/** Format a string. */
	format(template: string, variables?: Record<string, any>): Promise<string>;

	/** Clipboard utilities. */
	utility: {
		getClipboard(): Promise<string>;
		setClipboard(text: string): Promise<void>;
	};

	/** Date formatting helpers (Moment-like). */
	date: {
		now(format?: string, offset?: number): string;
		tomorrow(format?: string): string;
		yesterday(format?: string): string;
	};

	/** AI helpers. */
	ai: {
		prompt(
			prompt: string,
			model: string | { name: string },
			settings?: object,
		): Promise<object>;
		getModels(): string[];
		getMaxTokens(model: string): number;
		countTokens(text: string, model: string): number;
	};

	/** Shared variable bag for passing data between actions. */
	vars?: Record<string, unknown>;
}
export interface QuickAddParams {
	app: Obsidian.App;
	quickAddApi: QuickAddApi;
	variables: Record<string, unknown>;
	obsidian: typeof Obsidian; // injected runtime API
	abort: (message?: string) => never; // stops execution
}
