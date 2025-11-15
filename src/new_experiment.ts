import type { App, TFile, Notice } from "obsidian";
import type { QuickAddParams } from "./quickadd";

/**
 * Entry point for QuickAdd user scripts.
 * QuickAdd will call this default export with the params object.
 */
export default async function main({
	app,
	quickAddApi,
	obsidian,
}: QuickAddParams): Promise<void> {
	const { Notice } = obsidian;

	// ---- prompt example ----
	const book = await quickAddApi.inputPrompt("Which book?");
	if (!book) {
		// Optional: show a notice (typed via Obsidian API)
		new Notice("Cancelled.");
		return;
	}

	// ---- access vault ----
	const allFiles: TFile[] = app.vault.getMarkdownFiles();

	// (You'll add logic here to find next experiment number)
	// const nextExp = computeNextExperiment(allFiles, book);

	// ---- template load example ----
	// const templatePath = "Templates/experiment.md";
	// const templateContent = await app.vault.adapter.read(templatePath);

	// ---- file creation example ----
	// const newFilePath = `Lab/Experiments/EXP-${nextExp}-${book}.md`;
	// await app.vault.create(newFilePath, templateContent);

	// ---- open the file example ----
	// const newFile = app.vault.getAbstractFileByPath(newFilePath);
	// if (newFile instanceof TFile) {
	//     const leaf = app.workspace.getLeaf(true);
	//     await leaf.openFile(newFile);
	// }

	new Notice("Script!");

	// Script done
}
