import type * as Obsidian from "obsidian";

export interface QuickAddApi {
	inputPrompt(prompt: string, value?: string): Promise<string | null>;
	suggester?(display: string[], value: string[]): Promise<string | null>;
	vars?: Record<string, unknown>;
}

export interface QuickAddParams {
	app: Obsidian.App;
	quickAddApi: QuickAddApi;
	variables: Record<string, unknown>;
	obsidian: typeof Obsidian; // injected runtime API
	abort: (message?: string) => never; // stops execution
}
